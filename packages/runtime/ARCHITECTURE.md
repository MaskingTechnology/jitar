
# @jitar/runtime — Architecture

High-level architecture of the runtime package. For conventions, exports and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Provides the two **runtimes** of a Jitar process: a `Client` (browser / remote application) and a `Server` (one configured service).
- Assembles each runtime from configuration with a **builder** (`ClientBuilder`, `ServerBuilder`); the runtimes only receive fully built parts.
- Hosts the **`__run` global** that the generated remote stubs (see `@jitar/build`) call to run a procedure in another segment.
- Exposes **transport-agnostic** server operations (run, provide, health, worker management); `@jitar/http` maps them onto routes.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>StartServer command"]
        HTTP["@jitar/http<br/>HttpServer, HttpRemote"]
        JITAR["jitar (client entry)<br/>re-exports ClientBuilder"]
    end

    subgraph RUNTIME["@jitar/runtime"]
        SB[ServerBuilder]
        S[Server]
        CB[ClientBuilder]
        C[Client]
    end

    subgraph Dependencies
        SV["@jitar/services<br/>LocalProxy, LocalWorker, LocalGateway, ..."]
        EX["@jitar/execution<br/>ExecutionManager, Request, ErrorConverter"]
        MW["@jitar/middleware<br/>MiddlewareManager"]
        SO["@jitar/sourcing<br/>SourcingManager"]
        OT["@jitar/configuration, health, logging,<br/>scheduling, serialization, errors"]
    end

    CLI --> SB
    HTTP --> S
    JITAR --> CB
    SB --> S
    CB --> C
    RUNTIME --> SV & EX & MW & SO & OT
```

- **`@jitar/cli`** builds a `Server` with `ServerBuilder` (an `HttpRemoteBuilder` in the constructor, a local sourcing manager for the runtime target in `build`) and hands it to `HttpServer`. It also builds the service URL from the `http` host and port and passes it to `build`, because the address of a service is transport knowledge.
- **`@jitar/http`** calls the `Server` operations and turns `ServerResponse` objects into HTTP responses.
- **Browser applications** build a `Client` with `ClientBuilder` (via the `jitar` package) and an `HttpRemoteBuilder`.
- The runtime is **composition glue**: the actual work (running, providing, health, scheduling) happens in the services and managers of the dependencies.

## Layered structure

```mermaid
flowchart TB
    subgraph Shared["src/ — shared"]
        RT["Runtime<br/>(abstract, registers globals)"]
        RM[RunnerMiddleware]
        ECR[ExecutionClassResolver]
        JS[jitarSegment]
        LS[definitions/LifecycleStates]
        RAR[errors/RuntimeAlreadyRegistered]
    end

    subgraph Client["src/client/"]
        CB[ClientBuilder]
        C[Client]
        CE[errors/]
    end

    subgraph Server["src/server/"]
        SB[ServerBuilder]
        S[Server]
        RSM[ResourceManager]
        SD["definitions/ContentTypes"]
        ST["types/ (requests, ServerResponse)"]
        SE[errors/]
    end

    C -- extends --> RT
    S -- extends --> RT
    C & S --> RM & LS
    CB & SB --> ECR & JS
    CB --> C
    SB --> S & RSM
    S --> RSM & SD & ST
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Shared | `src/*.ts`, `src/definitions/`, `src/errors/` | Runtime base class, middleware/serialization adapters, the `@jitar` segment, lifecycle states |
| Client | `src/client/` | Client runtime and its builder |
| Server | `src/server/` | Server runtime, its builder, setUp/tearDown scripts, request/response types |
| Errors | `*/errors/` | One class per failure, co-located with the code that throws it |

- **Mirrored sides**: `client/` and `server/` each hold a `Runtime` subclass + builder + `errors/`; shared parts live at the root.
- **No cross-side imports**: `client/` and `server/` only depend on the root, never on each other.
- **Single barrel**: `src/index.ts` is the only public surface (definitions, client, server). Adapters, `Runtime`, `ResourceManager` and errors stay internal.
- **Tests mirror `src/`** under `test/`, with shared doubles in `test/fixtures/`.

## Runtime model

```mermaid
classDiagram
    class Runtime {
        <<abstract>>
        +getTrustKey()* string?
        +runInternal(request)* Response
        -run(fqn, version, args, sourceRequest)
        -registerGlobals()
    }
    class Client {
        state: LifecycleState
        worker: LocalWorker
        start() / stop()
        run(request)
    }
    class Server {
        state: LifecycleState
        proxy: LocalProxy
        start() / stop()
        run(RunRequest) ServerResponse
        provide(ProvideRequest) ServerResponse
        getHealth() / isHealthy()
        addWorker() / reportWorker() / removeWorker()
    }
    class LocalProxy {
        provider: Provider
        runner: Runner
    }
    class ResourceManager {
        start() setUp scripts
        stop() tearDown scripts
    }

    Runtime <|-- Client
    Runtime <|-- Server
    Client *-- LocalWorker
    Client *-- MiddlewareManager
    Client *-- RequestPool
    Server *-- LocalProxy
    Server *-- MiddlewareManager
    Server *-- ResourceManager
    Server *-- RemoteWorkerBuilder
    LocalWorker --> RemoteGateway : gateway
```

- **`Runtime`** is a Template Method base: it owns the global `__run` and leaves `getTrustKey()` and `runInternal()` to the subclasses.
- **`Client`** wraps a `LocalWorker` that delegates to a `RemoteGateway`; it has no trust key.
- **`Server`** always wraps a `LocalProxy` (provider + runner); the trust key comes from the proxy.

## Pipelines

### Building a server (`ServerBuilder`)

```mermaid
flowchart TD
    A["build(ServiceConfiguration, url, sourcingManager, logLevel?)"] --> B{more than one<br/>service type?}
    B -- yes --> E1[throw MultipleServicesConfigured]
    B -- no --> C[Logger, HealthManager, ScheduleManager]
    C --> D{service type}
    D -- gateway --> G["LocalProxy(DummyProvider, LocalGateway + WorkerManager)"]
    D -- worker --> W["LocalProxy(DummyProvider, LocalWorker [+ RemoteGateway])"]
    D -- repository --> R["LocalProxy(LocalRepository, DummyRunner)"]
    D -- proxy --> P["LocalProxy(RemoteRepository, RemoteGateway)"]
    D -- standalone --> SA["LocalProxy(LocalRepository, LocalWorker)"]
    D -- none --> E2[throw NoServiceConfigured]
    G & W & R & P & SA --> F["ResourceManager, MiddlewareManager,<br/>RemoteWorkerBuilder"]
    F --> S[new Server]
```

- **Schedule manager**: the builders create the `ScheduleManager` and hand it to the services and the `Server` / `Client`, which start it last and stop it first. Services only create a task when it needs to run (a gateway monitor on start, a worker report after registering); a task created before the manager starts runs once it starts.

- **Uniform shape**: every service type becomes a `LocalProxy`; unused roles are filled with `DummyProvider` / `DummyRunner` (Null Object).
- **Worker-based services** get an `ExecutionManager` loaded from `./<segment>.segment.js` files, plus `jitarSegment`, and a `Serializer` with an `ExecutionClassResolver`.
- **Filenames are normalized**: setUp, tearDown, middleware and health check names get a `.js` extension when missing.
- **Repositories** may fork the `SourcingManager` to an `assetRoot` and resolve asset globs at build time (the only async step).

### Building a client (`ClientBuilder`)

```mermaid
flowchart LR
    A["build({ remoteUrl, middleware?, segments?, logLevel? })"] --> B[Remote via RemoteBuilder]
    A --> C["RemoteSourcingManager(remoteUrl)"]
    C --> D[HealthManager]
    C --> E["MiddlewareManager<br/>+ configured middleware"]
    C --> F["ExecutionManager<br/>+ configured segments + jitarSegment"]
    F --> G["Serializer<br/>(ExecutionClassResolver)"]
    A --> H["ScheduleManager<br/>(Logger, default WARN)"]
    B --> I["RemoteGateway"]
    I & D & F & G & H --> J[LocalWorker]
    J & E & H --> K[new Client]
```

- Synchronous; modules are sourced from the remote server, not from disk.
- Segments and middleware are passed as **objects** (bundled by the app), unlike the server, which receives **filenames**.

### Request flow

```mermaid
sequenceDiagram
    participant T as Transport (HttpServer)
    participant S as Server
    participant MM as MiddlewareManager
    participant RM as RunnerMiddleware
    participant P as LocalProxy
    participant R as Remote stub (__run)

    T->>S: run(RunRequest)
    S->>S: assureStarted, validate FQN, parse version, map args/headers
    S->>MM: handle(Request)
    MM->>MM: user middleware chain
    MM->>RM: handle(request, next)
    RM->>P: run(request)
    P-->>S: Response
    S-->>T: ServerResponse { result, contentType, headers, status }

    Note over R,P: Internal call from a procedure
    R->>S: __run(fqn, version, args, this) → runInternal
    S->>P: run(request) (no middleware, trust key header added)
    P-->>R: result, or throw when status ≠ OK
```

- **External requests** (`Server.run`) go through middleware; **internal requests** (`__run` → `Server.runInternal`) bypass it.
- **Client**: `__run` → `runInternal` → `RequestPool` (max 20 concurrent) → `Client.run` → middleware → `LocalWorker`. Client middleware therefore applies to every call.
- **Header propagation**: `#run` copies the headers of the source request and adds `HeaderKeys.JITAR_TRUST_KEY` when the runtime has a trust key.

## Key patterns

### Builder + dependency injection

```mermaid
flowchart LR
    CFG[(configuration)] --> B["Builder<br/>buildX() per part"] --> P["parts<br/>managers, services, adapters"] --> R["Runtime<br/>Configuration object"]
```

- Builders own **all wiring**; each part has its own private `#buildX()` method.
- Runtimes take a single readonly `Configuration` record and store parts in `#private` fields.
- External dependencies are injected into builders (`SourcingManager`, `RemoteBuilder`), so transports and file systems are swappable (HTTP in production, in-memory doubles in tests).

### Adapters

- **`RunnerMiddleware`** — adapts a `Runner` (worker or proxy) into the last link of the middleware chain; added on start, after the managers have started.
- **`ExecutionClassResolver`** — adapts an `ExecutionManager` into a `ClassResolver`, so the serializer maps classes ↔ FQNs from the loaded segments.
- **`jitarSegment`** — a pre-built `Segment('@jitar')` that registers the general errors (`@jitar/errors`) and the execution errors as serializable classes on both sides.

### Global registration (`__run`)

```mermaid
flowchart LR
    B[Builder] -- new --> RT["Runtime constructor"]
    RT --> Q{"globalThis.__run<br/>already set?"}
    Q -- yes --> E[throw RuntimeAlreadyRegistered]
    Q -- no --> G["set __run = run<br/>set ProcedureNotAccessible"]
```

- Remote stubs call the globals instead of importing the runtime, so they can be bundled separately from Jitar.
- **One runtime per process**: globals are never released, so a second runtime (even after the first stopped) is rejected.

### Lifecycle state machine

```mermaid
stateDiagram-v2
    [*] --> created
    created --> starting: start()
    starting --> started: set up succeeded
    starting --> stopped: set up failed (rolled back)
    started --> stopping: stop()
    stopping --> stopped: tear down (ok or failed)
    stopped --> [*]
    note right of stopped
        start() throws
        Client/ServerRestartNotSupported
    end note
```

- **One-shot**: `stop()` is a clean-up, not a pause; managers clear what the builder added, so restart is not supported.
- **Idempotent calls**: `start()` outside `created` and `stop()` outside `started` do nothing (except `start()` in `stopped`).
- **Guarded operations**: every `Server` operation responds `ServerNotStarted` (503) unless `started`; `runInternal()` is not guarded.

### Start-up and roll back (`Server`)

```mermaid
sequenceDiagram
    participant S as Server
    participant RS as ResourceManager
    participant MM as MiddlewareManager
    participant P as LocalProxy

    S->>RS: start() — setUp scripts in parallel
    Note over S,RS: failure → no roll back, no tearDown
    par
        S->>P: start()
    and
        S->>MM: start()
    end
    alt any failed (allSettled)
        S->>MM: stop()
        S->>P: stop()
        S->>RS: stop() — tearDown scripts
        Note over S: failures logged as warnings,<br/>original error rethrown
    else all ok
        S->>MM: addMiddleware(RunnerMiddleware(proxy))
        S->>S: ScheduleManager.start() — last, so tasks only run once everything is started
    end
```

- **Wait, then roll back**: `Promise.allSettled` ensures nothing is still starting while rolling back.
- **Best effort**: every roll back step runs; the original error is the one reported (wrapped in `StartingServerFailed`).
- **Teardown order** is the reverse of start: first the `ScheduleManager` (waits up to its `stopTimeout`, 5 s by default, for running tasks; a task still running after that keeps running while shutdown proceeds), then middleware + proxy, then tearDown scripts. A failed start never starts the schedule manager, so the roll back leaves it alone.
- `Client` follows the same pattern without resources and without logging (no logger).

### Error handling

```mermaid
flowchart LR
    subgraph Returned["Server operations — returned"]
        O1["MissingProcedureName / InvalidProcedureName /<br/>InvalidWorkerState / LocalGatewayNotAvailable<br/>(BadRequest)"]
        O2["ServerNotStarted<br/>(ServiceUnavailable)"]
        O3[errors from services / execution]
        O1 & O2 & O3 --> H["handleError → log<br/>ErrorConverter.toStatus"] --> SR["ServerResponse<br/>{ message, status }"]
    end

    subgraph Thrown["Build & lifecycle — thrown"]
        T1["NoServiceConfigured /<br/>MultipleServicesConfigured /<br/>RuntimeAlreadyRegistered"]
        T2[any start/stop error] --> T3["Starting/Stopping{Client,Server}Failed<br/>{ cause }"]
    end
```

- **Operations never throw**: errors are logged (`warn` for `provide`, `error` otherwise) and returned with an HTTP-like status code.
- **Status mapping** comes from `ErrorConverter` in `@jitar/execution`, shared with the execution manager and `HttpRemote`.
- **Operation errors extend `@jitar/errors` bases** to get the right status; build/lifecycle errors extend `Error` and wrap with `{ cause }`.

### Response shaping

- Every operation returns `ServerResponse { result, contentType, headers, status }` via small `#respondX()` helpers.
- `contentType` is derived from the result value (`ContentTypes`: null, undefined, boolean, number, JSON, text); files keep their own MIME type.
- Error results are reduced to their message; headers are converted from `Map` to `Record`.

## Design decisions

- **Builders assemble, runtimes orchestrate** — runtimes contain lifecycle and request logic only; no construction of dependencies.
- **Transport-agnostic server** — plain request/response objects; HTTP specifics live in `@jitar/http`.
- **Everything is a `LocalProxy`** — five service types share one runtime shape thanks to dummy provider/runner implementations.
- **Globals for remote stubs** — decouples generated code from the runtime; enforces one runtime per process.
- **Middleware only on external server requests** — internal `__run` calls bypass server middleware.
- **One-shot lifecycle with roll back** — a failed start cleans up what started; tearDown only runs when setUp succeeded.
- **SetUp / tearDown scripts run in parallel** — ordering is the application's concern (group dependent steps into one script).
- **Conservative defaults** — client log level `WARN`, version `Version.DEFAULT` when missing, at most one service per configuration.
