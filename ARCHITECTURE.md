
# Jitar — Architecture

High-level architecture of the Jitar monorepo: what the packages are, how they connect and which design decisions shape the whole. Every package has its own, more detailed architecture document (see [Package documents](#package-documents)). For conventions and commands, see [`AGENTS.md`](./AGENTS.md) and [`CODING_STANDARDS.md`](./CODING_STANDARDS.md).

## Purpose

- Jitar is a **distributed runtime** for full-stack JavaScript and TypeScript applications: an application is written as a (modular) **monolith** and **split by configuration** into segments that run across servers and browsers.
- Two phases:
  - **Build time** — `jitar build` reads the application's ES modules and segment configuration, and generates per-segment code in which calls to procedures of other segments are replaced by **remote stubs**.
  - **Run time** — `jitar start` runs one **service** per process (gateway, worker, repository, proxy or standalone); a browser **client** runs the client segments. Stubs call `__run`, and the runtime routes the call to a worker that holds the procedure.
- Calling a procedure looks the same whether it runs in the same process, on another server or from a browser; distribution is a deployment decision, not a code change.

## Packages

| Group | Package | Responsibility |
| --- | --- | --- |
| **Distribution** | `jitar` | The only published runtime package. Bundles all internal packages into three entry points: server library (`jitar`), browser client (`jitar/client`) and the `jitar` binary. |
| | `@jitar/plugin-vite` | Published Vite plugin: builds and serves the client app, replaces non-client procedures with remote calls and generates the client bundle. |
| **Tooling** | `@jitar/cli` | Parses the command line and runs a command (`init`, `build`, `start`, ...); wires the runtime to HTTP. |
| | `@jitar/init` | Creates a project from a bundled template (`backend`, `react`, `vue`). |
| | `@jitar/build` | Reads the application into a model and generates segment files, local modules and remote stubs. |
| | `@jitar/analysis` | Parses (and reflects) ES modules into an outline model that can be rewritten and turned back into code. |
| **Runtime** | `@jitar/runtime` | Builds and runs a `Server` (one service) or a `Client`; owns the `__run` global. |
| | `@jitar/services` | The service roles (gateway, worker, repository, proxy, standalone) in local and remote variants. |
| | `@jitar/http` | HTTP transport: `HttpServer` (Express) on the server side, `HttpRemote` (fetch) on the calling side. |
| **Execution** | `@jitar/execution` | In-memory execution model (segments, procedures, versioned implementations) and local execution of a `Request` into a `Response`. |
| | `@jitar/middleware` | Ordered middleware chain around every external request. |
| | `@jitar/serialization` | Self-describing, JSON-safe (de)serialization of rich values between runtimes. |
| **Infrastructure** | `@jitar/configuration` | Loads `.env`, reads and validates `jitar.json` (runtime) and service configuration files. |
| | `@jitar/sourcing` | Sandboxed file access and module importing below a root path. |
| | `@jitar/health` | Runs health checks and combines them into a service's health. |
| | `@jitar/scheduling` | Named, recurring tasks (worker reports, gateway monitoring). |
| **Foundation** | `@jitar/errors` | Status-bearing base errors (`BadRequest`, `NotFound`, `ServerError`, ...). |
| | `@jitar/validation` | Declarative validation schemes for untyped input; returns results, never throws. |
| | `@jitar/logging` | Dependency-free, level-filtered `Logger`. |

- **Published**: only `jitar` and `@jitar/plugin-vite`. All `@jitar/*` runtime packages are private and bundled into `jitar`, so they can change their APIs without a release of their own.
- **Leaf packages** (no `@jitar/*` dependencies): `errors`, `validation`, `logging`, `analysis`, `init`.

## Package dependencies

Arrows point from a package to the packages it depends on (`package.json` dependencies). Packages are layered: a package only depends on packages in lower layers.

```mermaid
flowchart TB
    subgraph Distribution
        JITAR[jitar]
        VITE["@jitar/plugin-vite"]
    end

    subgraph Tooling
        CLI["@jitar/cli"]
        INIT["@jitar/init"]
        BUILD["@jitar/build"]
    end

    subgraph Runtime
        HTTP["@jitar/http"]
        RT["@jitar/runtime"]
        SV["@jitar/services"]
    end

    subgraph Execution
        MW["@jitar/middleware"]
        EX["@jitar/execution"]
        SER["@jitar/serialization"]
    end

    subgraph Infrastructure
        CONF["@jitar/configuration"]
        HE["@jitar/health"]
        SCH["@jitar/scheduling"]
        SO["@jitar/sourcing"]
    end

    subgraph Foundation
        AN["@jitar/analysis"]
        ERR["@jitar/errors"]
        VAL["@jitar/validation"]
        LOG["@jitar/logging"]
    end

    VITE -. peer .-> JITAR
    JITAR -. bundles .-> CLI & RT & HTTP & BUILD & CONF & EX & MW & HE & ERR

    CLI --> INIT & BUILD & HTTP & RT & CONF & SO & LOG
    BUILD --> AN & CONF & EX & LOG & SO

    HTTP --> RT & SV & EX & SO & VAL & ERR
    RT --> SV & MW & EX & SER & CONF & HE & SCH & SO & LOG & ERR
    SV --> EX & SER & HE & SCH & SO & ERR

    MW --> EX & SO
    EX --> SO & ERR
    SER --> AN & ERR

    CONF --> SO & VAL
    HE --> SO
    SCH --> LOG
    SO --> ERR
```

- **`@jitar/sourcing`** is the most shared package: everything that loads files or modules depends on it. Execution, middleware and health only use its `ModuleImporter` interface (type-only).
- **`@jitar/execution`** provides the shared vocabulary (`Request`, `Response`, `Runner`, `Version`, access levels, `ErrorConverter`) used by everything that runs or transports procedures.
- **`@jitar/http` is on top of the runtime, not below it**: `@jitar/runtime` and `@jitar/services` only know the `Remote` / `RemoteBuilder` interfaces; the CLI (server) and the client bundle plug in the HTTP implementation.
- **Build and runtime share only the model vocabulary**: `@jitar/build` uses `AccessLevels` and `VersionParser` from `@jitar/execution`, and the generated code imports the model classes from `jitar`.

### Entry points

```mermaid
flowchart LR
    subgraph jitar["jitar (published)"]
        LIB["jitar<br/>lib.ts"]
        CLIENT["jitar/client<br/>client.ts"]
        BIN["jitar binary<br/>cli.ts"]
    end

    APP["Application code<br/>errors, Middleware, HealthCheck"] --> LIB
    SEG["Generated segment files"] --> LIB
    VITE["@jitar/plugin-vite"] -->|"BuildHelper,<br/>LocalConfigurationManager"| LIB
    BUNDLE["Generated client bundle<br/>(browser)"] --> CLIENT
    DEV["Developer shell"] --> BIN

    LIB -.-> L1["errors, execution, middleware,<br/>health, build, configuration"]
    CLIENT -.-> C1["errors, execution, middleware,<br/>runtime (ClientBuilder), http (HttpRemoteBuilder)"]
    BIN -.-> B1["cli → init, build, runtime,<br/>services, http, ..."]
```

- **`lib.ts` and `cli.ts` share one build**, so the runtime and the application share one copy of every class; the runtime relies on `instanceof` checks (segments, parameters, errors).
- **`client.ts` is a separate, browser-resolved build**: no server code or Node.js API reaches the browser.

## Build time

```mermaid
flowchart LR
    subgraph Input["Application (source)"]
        SRC["ES modules<br/>(compiled TS/JS)"]
        SEGC["segments/*.json"]
        RESC["resources/*.json"]
        JJ["jitar.json"]
    end

    subgraph Build["@jitar/build"]
        READ["source/<br/>read + model<br/>(ApplicationReader)"]
        APPM[("Application model")]
        GEN["target/<br/>generate + write"]
    end

    subgraph Output["Target"]
        SEGF["&lt;segment&gt;.segment.js<br/>(registers classes + procedures)"]
        LOC["local modules<br/>(per segment)"]
        REM["remote stubs<br/>(call __run)"]
    end

    JJ -->|"@jitar/configuration"| Build
    SRC -->|"@jitar/analysis Parser"| READ
    SEGC & RESC --> READ
    READ --> APPM --> GEN
    GEN --> SEGF & LOC & REM
```

- **Read, then generate**: the full application model is built and validated first; generation never fails on configuration errors.
- **Code from models, not templates**: `@jitar/analysis` parses each module into an outline (`ES*` model); the build rewrites cloned models and calls `toString()`. Opaque code (function bodies) is sliced, not regenerated, so semantics and formatting are kept.
- **Segment files** construct the execution model with the fluent API of `@jitar/execution` (`new Segment(...).addProcedure(new Procedure(...).addImplementation(...))`), imported from `jitar`.
- **Remote stubs** keep the signature of a procedure but call the global `__run(fqn, version, args, this)`, so a module can be bundled independently of the runtime.
- **Two entry points**: `BuildManager` (full build to disk, used by `jitar build`) and `BuildHelper` (on-demand generation of one module or segment, used by `@jitar/plugin-vite`).
- **Conservative defaults**: a procedure without segment configuration is `private`, version `0.0.0`.

## Run time

### Services and topology

A server runs **exactly one service**, chosen by its service configuration. Every service is a `LocalProxy` that combines a **provider** (serves files) with a **runner** (runs procedures); unused roles are filled with null objects (`DummyProvider` / `DummyRunner`).

| Service | Runner | Provider | Role |
| --- | --- | --- | --- |
| `standalone` | `LocalWorker` (no gateway) | `LocalRepository` | Everything in one process (development, small deployments). |
| `proxy` | `RemoteGateway` | `RemoteRepository` | Single public entry point; forwards RPC calls and file requests. |
| `gateway` | `LocalGateway` | — | Registers workers and load balances procedure calls over them. |
| `worker` | `LocalWorker` (+ `RemoteGateway`) | — | Runs the procedures of its segments; registers at a gateway. |
| `repository` | — | `LocalRepository` | Serves the application's static assets. |

```mermaid
flowchart LR
    B["Browser<br/>Client (jitar/client)"] -->|"HTTP"| P["proxy"]
    P -->|"run"| G["gateway"]
    P -->|"provide"| R["repository"]
    G -->|"round robin per FQN"| W1["worker<br/>segment A"]
    G --> W2["worker<br/>segment A + B"]
    W1 & W2 -.->|"register + report<br/>(heartbeat)"| G
    W1 -->|"call to other segment"| G
```

- **Workers register** at their gateway with the names of the procedures they expose, then **report** at a fixed interval. A gateway degrades a worker that stops reporting to `unavailable` and finally `stopped`, and removes it.
- **Self-healing**: a restarted gateway forgets its workers; a worker re-registers when its next report returns `NotFound`.
- **Local / remote pairs**: every role has a local variant (does the work) and a remote variant (forwards over a `Remote`). The remote variants are thin and transport-agnostic.

### Runtime composition

```mermaid
flowchart TB
    subgraph Process["Server process (jitar start)"]
        CLI["@jitar/cli<br/>StartServer"]
        HS["@jitar/http<br/>HttpServer"]
        S["@jitar/runtime<br/>Server"]
        MM["MiddlewareManager"]
        LP["@jitar/services<br/>LocalProxy"]
        LW["LocalWorker"]
        EM["@jitar/execution<br/>ExecutionManager"]
        HM["HealthManager"]
        SM["ScheduleManager"]
        SZ["Serializer"]
        SRC["SourcingManager"]
        HR["HttpRemote"]
    end

    CLI -->|"configuration → ServerBuilder"| S
    CLI --> HS --> S
    S --> MM --> LP --> LW
    LW --> EM & HM & SM & SZ
    LW -->|"RemoteGateway"| HR
    EM & MM & HM -->|"ModuleImporter"| SRC
```

- **Builders assemble, runtimes orchestrate**: `ServerBuilder` / `ClientBuilder` create and inject every part from configuration; `Server` / `Client` only hold lifecycle and request logic.
- **The CLI is the only place that knows about HTTP**: it creates the `HttpRemoteBuilder`, builds the service URL from the `http` configuration and hands the `Server` to `HttpServer`.
- **The client** is the same structure in the browser: a `LocalWorker` with the client segments, a `RemoteGateway` to the proxy, a `RequestPool` limiting concurrent requests, and middleware objects instead of files.

### Procedure call

```mermaid
sequenceDiagram
    participant Stub as Remote stub (caller segment)
    participant RTA as Runtime A (__run)
    participant LWA as LocalWorker A
    participant GW as Gateway
    participant HSB as HttpServer B
    participant SB as Server B
    participant MW as Middleware chain
    participant LWB as LocalWorker B
    participant EM as ExecutionManager B

    Stub->>RTA: __run(fqn, version, args, this)
    RTA->>LWA: runInternal (headers copied, trust key added)
    LWA->>LWA: not exposed here → serialize args
    LWA->>GW: run via RemoteGateway (HTTP)
    GW->>GW: WorkerBalancer for fqn → next available worker
    GW->>HSB: run via RemoteWorker (HTTP)
    HSB->>SB: run(RunRequest)
    SB->>MW: handle(request)
    MW->>LWB: RunnerMiddleware → run
    LWB->>LWB: access + trust key check, deserialize args
    LWB->>EM: run(request)
    EM->>EM: resolve procedure + version, extract arguments
    EM-->>LWB: Response (status, result)
    LWB-->>Stub: serialized result back along the chain, deserialized at A
```

- **`Runner` is the universal seam**: `ExecutionManager`, workers, gateways, proxies, the request pool and remotes all implement `run(request): Promise<Response>`, so they can be stacked and replaced freely.
- **Middleware only on external requests**: requests that enter a server go through the middleware chain; internal `__run` calls bypass the server's middleware. On the client, every call passes the client middleware.
- **Serialization only at the worker edge**: `LocalWorker` serializes before forwarding and deserializes on receipt, signalled by the `x-jitar-data-encoding` header; gateways and proxies pass data through untouched.
- **Request as `this`**: a procedure runs with the `Request` as `this`, so headers (trust key, authentication) propagate to the calls it makes.
- **Versioning**: a request for a version is served by the exact implementation or the closest lower one.

## Cross-cutting design

### Dependency inversion at the boundaries

The core never depends on the outside world; it defines interfaces that outer packages implement.

| Interface (owner) | Implemented by | Decouples |
| --- | --- | --- |
| `Runner` (`@jitar/execution`) | `ExecutionManager`, services, `RequestPool` | Execution from distribution |
| `Remote`, `RemoteBuilder` (`@jitar/services`) | `HttpRemote`, `HttpRemoteBuilder` (`@jitar/http`) | Services and runtime from the transport |
| `ModuleImporter` (`@jitar/sourcing`) | `SourcingManager` (local or remote) | Execution, middleware and health from the file system |
| `ClassResolver` (`@jitar/serialization`) | `ExecutionClassResolver` (`@jitar/runtime`) | Serializer from the application's classes |
| `__run` global (`@jitar/runtime`) | `Server`, `Client` | Generated code from the runtime |

- Consequence: another transport could replace `@jitar/http` by implementing `Remote` / `RemoteBuilder`, and tests use in-memory doubles instead of a network or file system.
- The `__run` global allows **one runtime per process**; a second one is rejected.

### Uniform shapes

- **Every server is a `LocalProxy`** with a runner and a provider; null objects fill unused roles instead of optional checks.
- **One request model**: `Request` / `Response` with lower-cased header maps, mutable on purpose so middleware can change them.
- **One error model**: errors extend a status-bearing base from `@jitar/errors`; `ErrorConverter` maps errors to status codes and back, so an error thrown on a worker reaches the caller with a matching status and error class (`BadRequest`, `NotFound`, ...).
- **Execution errors vs. application errors**: "could not run this" (not found, bad arguments) is thrown; "the procedure ran and failed" is returned as a `Response` with a status.

### Lifecycle

- **One-shot lifecycle**: `Server`, `Client` and their managers start once and stop once; `stop()` is a clean-up, not a pause, and a restart is not supported.
- **Roll back on failed start**: everything that started is stopped again (`Promise.allSettled`), the original error is rethrown, wrapped once by the runtime.
- **All-or-nothing loading**: segments, middleware and health checks are imported and validated before any is added.
- **Ordered start / stop**: the `ScheduleManager` starts last and stops first, so recurring tasks only run while everything else is up.
- **Health drives availability**: a service's state (`available` / `unavailable`) follows its health checks; a failing check counts as unhealthy, never as an error, and so does a slow one when the check sets a `timeout` (without one, a check has no time limit).

### Configuration and validation at the edges

- **Validate at trust boundaries**: configuration files (`@jitar/configuration`) and HTTP input (`@jitar/http`) are checked with `@jitar/validation` schemes; inside, values are trusted to have the right shape.
- **Fail loudly on explicit input**: a given configuration or environment file must exist and every used variable must be set. Only the runtime configuration (`jitar.json`) has defaults.
- **Shape here, semantics there**: configuration validates structure; the runtime validates meaning (for example, exactly one service type).

### Cross-environment code

- Everything reachable from `jitar/client` — execution, middleware, health, scheduling, serialization, validation, services (client parts), runtime (client parts), `HttpRemote` — is **browser-safe**: no `node:*` imports, file access only through injected interfaces.
- Node.js-only packages (`cli`, `init`, `build`, `sourcing`'s local managers, `HttpServer`) are never imported from the client entry.

## Security model

Jitar secures **itself**; applications secure **themselves** (see [`AGENTS.md`](./AGENTS.md#security-boundary)).

```mermaid
flowchart LR
    subgraph Untrusted
        U["Requests without a trust key<br/>(public RPC, mostly via the proxy)"]
    end
    subgraph Jitar["Jitar's responsibility"]
        H["@jitar/http<br/>structural validation, body limits,<br/>path decoding, no leaked internals"]
        K["LocalGateway / LocalWorker<br/>trust key + access levels"]
        S["@jitar/sourcing<br/>paths checked against the root"]
        Z["@jitar/serialization<br/>allow-lists, no prototype writes"]
    end
    subgraph App["Application's responsibility"]
        A["middleware: authentication,<br/>authorization, CSRF, rate limiting"]
    end

    U --> H --> A --> K
    H -.-> S
    K -.-> Z
```

- **Access levels**: `public` procedures can be called by anyone, `protected` ones need a valid trust key (`x-jitar-trust-key`), `private` ones are never exposed (reported as not found).
- **Trust key**: the only gate Jitar has. It guards worker registration and protected procedures, is checked by the runtime (not the transport) and is never logged. Without a configured key, everything is trusted (open by default for local setups).
- **Untrusted input everywhere at the edge**: HTTP input is parsed as untrusted; deserialization reconstructs types from allow-lists only; file paths are checked lexically to stay inside the sandbox root (symlinks inside the root are followed, so they must not point outside it) and error messages never leak absolute paths.
- **Known limit**: the trust key vouches for the sender, not the channel; full trust inside a cluster needs mTLS, which is not supported yet.

## Key design decisions

- **Monolith in, distributed out** — the application is written without remoting code; segmentation is configuration, and the build generates the remoting. Moving a procedure to another segment is a configuration change.
- **Build-time code generation over runtime proxies** — remote stubs are generated as real modules, so bundlers, tree shaking and the browser handle them like any other code.
- **Transport-agnostic core** — execution, services and runtime work with plain request/response objects; HTTP is a plug-in at the outermost layer.
- **Gateway with heartbeats** — workers are discovered by registration and kept alive by reports; no external service registry is needed, and a restarted gateway heals itself.
- **Backward-compatible versioning** — procedures carry a semantic version and the closest lower implementation serves newer requests, so clients and workers can be upgraded independently, as long as the workers keep an implementation at or below every version that clients still request.
- **One published package, bundled internals** — users install one `jitar` version; internal packages are free to change. The bundle is minified without mangling, because serialization and errors rely on class names.
- **One copy of every class** — library and CLI share one build, because the runtime uses `instanceof` for segments, parameters and errors.
- **Self-describing serialization** — rich values (classes, errors, dates, maps, binary data) travel between runtimes; only the worker edge (de)serializes, and all runtimes must run the same wire format.
- **Secure by structure, open by default** — Jitar protects its own surface (paths, deserialization, error details, trust keys) by design; trust keys are opt-in, and application concerns (authentication, CSRF, rate limiting) are left to application middleware.
- **Conservative defaults** — procedures are `private` and `0.0.0` unless configured, remote file and module access is refused, the client logs at `WARN`, requests are limited by body size and pool size.
- **Minimal dependencies** — foundation packages have none; third-party runtime dependencies are limited to `express`, `glob`, `mime-types` and `dotenv`. The parser in `@jitar/analysis` is hand-written for that reason.

## Package documents

| Package | Document |
| --- | --- |
| `@jitar/analysis` | [packages/analysis/ARCHITECTURE.md](./packages/analysis/ARCHITECTURE.md) |
| `@jitar/build` | [packages/build/ARCHITECTURE.md](./packages/build/ARCHITECTURE.md) |
| `@jitar/cli` | [packages/cli/ARCHITECTURE.md](./packages/cli/ARCHITECTURE.md) |
| `@jitar/configuration` | [packages/configuration/ARCHITECTURE.md](./packages/configuration/ARCHITECTURE.md) |
| `@jitar/execution` | [packages/execution/ARCHITECTURE.md](./packages/execution/ARCHITECTURE.md) |
| `@jitar/health` | [packages/health/ARCHITECTURE.md](./packages/health/ARCHITECTURE.md) |
| `@jitar/http` | [packages/http/ARCHITECTURE.md](./packages/http/ARCHITECTURE.md) |
| `@jitar/init` | [packages/init/ARCHITECTURE.md](./packages/init/ARCHITECTURE.md) |
| `jitar` | [packages/jitar/ARCHITECTURE.md](./packages/jitar/ARCHITECTURE.md) |
| `@jitar/logging` | [packages/logging/ARCHITECTURE.md](./packages/logging/ARCHITECTURE.md) |
| `@jitar/middleware` | [packages/middleware/ARCHITECTURE.md](./packages/middleware/ARCHITECTURE.md) |
| `@jitar/plugin-vite` | [packages/plugin-vite/ARCHITECTURE.md](./packages/plugin-vite/ARCHITECTURE.md) |
| `@jitar/runtime` | [packages/runtime/ARCHITECTURE.md](./packages/runtime/ARCHITECTURE.md) |
| `@jitar/scheduling` | [packages/scheduling/ARCHITECTURE.md](./packages/scheduling/ARCHITECTURE.md) |
| `@jitar/serialization` | [packages/serialization/ARCHITECTURE.md](./packages/serialization/ARCHITECTURE.md) |
| `@jitar/services` | [packages/services/ARCHITECTURE.md](./packages/services/ARCHITECTURE.md) |
| `@jitar/sourcing` | [packages/sourcing/ARCHITECTURE.md](./packages/sourcing/ARCHITECTURE.md) |
| `@jitar/validation` | [packages/validation/ARCHITECTURE.md](./packages/validation/ARCHITECTURE.md) |

`@jitar/errors` has no architecture document: it only holds the status-bearing base error classes.
