
# @jitar/services — Architecture

High-level architecture of the services package. For conventions, constraints and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Implements the **runtime services** a Jitar server can play: gateway, worker, repository, proxy and standalone.
- Two roles: **runners** execute (or route) procedure requests, **providers** serve files.
- Every role has a **local** variant (does the work in this process) and a **remote** variant (forwards to another server through a `Remote`).
- Holds no transport and no configuration logic: the network is abstracted behind `Remote`, and wiring is done by `@jitar/runtime`.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        SB["@jitar/runtime<br/>ServerBuilder / Server"]
        CB["@jitar/runtime<br/>ClientBuilder / Client"]
        HTTP["@jitar/http<br/>HttpRemote(Builder)"]
    end

    subgraph SERVICES["@jitar/services"]
        PX[LocalProxy]
        SV["Gateways / Workers /<br/>Repositories / Dummies"]
        RP[RequestPool]
        RI["Remote / RemoteBuilder<br/>(interfaces)"]
    end

    subgraph Dependencies
        ER["@jitar/errors<br/>ServerError, NotFound, Unauthorized, NotImplemented"]
        EX["@jitar/execution<br/>Runner, Request, Response, ExecutionManager"]
        HE["@jitar/health<br/>HealthManager"]
        SC["@jitar/scheduling<br/>ScheduleManager"]
        SE["@jitar/serialization<br/>Serializer"]
        SO["@jitar/sourcing<br/>File, SourcingManager"]
    end

    SB --> PX & SV
    CB --> SV & RP
    HTTP -. implements .-> RI
    SV --> RI
    SERVICES --> ER & EX & HE & SC & SE & SO
```

- **Server** — `ServerBuilder` composes one `LocalProxy` per server; `Server` builds `RemoteWorker`s (via `RemoteWorkerBuilder`) when workers register at its `LocalGateway`.
- **Client** — a `LocalWorker` with a `RemoteGateway` (no registration), with a `RequestPool` in front to limit concurrent requests.
- **HTTP** — `@jitar/http` provides the `Remote` / `RemoteBuilder` implementations (dependency inversion: this package only defines the interfaces).
- **Private package** — not published; browser-safe, because `jitar/client` bundles `LocalWorker`, `RemoteGateway` and `RequestPool`.

## Layered structure

```mermaid
flowchart TB
    subgraph Contracts["Root — service contracts"]
        S[Service]
        PS[ProviderService]
        RS[RunnerService]
    end

    subgraph Roles["Role folders — local + remote implementations"]
        GW["gateway/<br/>LocalGateway, RemoteGateway,<br/>WorkerManager, WorkerBalancer"]
        WK["worker/<br/>LocalWorker, RemoteWorker,<br/>RemoteWorkerBuilder"]
        RE["repository/<br/>LocalRepository, RemoteRepository"]
    end

    subgraph Composition["Composition"]
        PX["proxy/<br/>LocalProxy"]
        DU["dummy/<br/>DummyProvider, DummyRunner"]
    end

    subgraph Common["common/ — shared infrastructure"]
        SM["StateManager,<br/>ReportedStateManager"]
        RM["Remote, RemoteBuilder"]
        RP[RequestPool]
        TK["utils/TrustKeyComparer"]
        DF["definitions/States, PoolStates"]
    end

    PX --> PS & RS
    DU --> PS & RS
    GW & WK & RE --> Contracts
    GW <--> WK
    Roles --> Common
    Composition --> Common
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Contracts | `src/*.ts` | `Service`, `ProviderService`, `RunnerService` interfaces |
| Roles | `src/{gateway,worker,repository}/` | Role interface + `Local*` / `Remote*` implementations, role-specific helpers, definitions and errors |
| Composition | `src/proxy/`, `src/dummy/` | Combine a provider and a runner into one server service; fill unused roles |
| Common | `src/common/` | Lifecycle state, network abstraction, request pooling, trust key comparison |

- **Gateway ↔ worker** depend on each other's interfaces only (`Gateway` holds `Worker`s; `LocalWorker` holds a `Gateway`).
- **Interface-first**: each role interface lives in its own file (`Gateway.ts`, `Worker.ts`, `Repository.ts`); role interfaces stay internal, only `RunnerService` / `ProviderService` are exported.
- **Single barrel**: only `src/index.ts`; errors, helpers and role interfaces are not exported.
- **Tests mirror `src/`** under `test/`, with shared test doubles in `test/fixtures/`.

## Service model

```mermaid
classDiagram
    class Service {
        <<interface>>
        url
        state
        start()
        stop()
        isHealthy()
        getHealth()
        updateState()
    }
    class Runner {
        <<interface>>
        run(request)
    }
    class ProviderService {
        <<interface>>
        provide(filename)
    }
    class RunnerService {
        <<interface>>
        trustKey
        getProcedureNames()
        hasProcedure(name)
    }
    class Repository {
        <<interface>>
    }
    class Gateway {
        <<interface>>
        addWorker(worker)
        reportWorker(id, state, trustKey?)
        removeWorker(id, trustKey?)
    }
    class Worker {
        <<interface>>
        id
        isAvailable()
        reportState(state)
    }

    Service <|-- ProviderService
    Service <|-- RunnerService
    Runner <|-- RunnerService
    ProviderService <|-- Repository
    RunnerService <|-- Gateway
    RunnerService <|-- Worker

    Repository <|.. LocalRepository
    Repository <|.. RemoteRepository
    Gateway <|.. LocalGateway
    Gateway <|.. RemoteGateway
    Worker <|.. LocalWorker
    Worker <|.. RemoteWorker
    ProviderService <|.. DummyProvider
    RunnerService <|.. DummyRunner
    ProviderService <|.. LocalProxy
    RunnerService <|.. LocalProxy
```

| Role | Local (does the work) | Remote (forwards via `Remote`) |
| --- | --- | --- |
| Gateway | `LocalGateway` — routes to registered workers through `WorkerManager` | `RemoteGateway` — run, add/report/remove worker on another server |
| Worker | `LocalWorker` — runs via `ExecutionManager`, else forwards to its gateway | `RemoteWorker` — gateway-side handle of a registered worker |
| Repository | `LocalRepository` — reads assets via `SourcingManager` | `RemoteRepository` — fetches files from another server |

- **`Runner`** comes from `@jitar/execution`, so every runner service can be used wherever the execution layer expects a runner.
- **Remote variants are thin**: lifecycle = `remote.connect()` / `disconnect()`, health and calls delegate to the `Remote`.
- **Remote variants don't know procedures**: `RemoteGateway` throws `NotImplemented` for `getProcedureNames` / `hasProcedure`; `RemoteWorker` only knows the names it registered with.

## Server compositions

`@jitar/runtime` wraps each server's service in a `LocalProxy`, so every server exposes both `run()` and `provide()`.

```mermaid
flowchart LR
    subgraph G["gateway"]
        G1[LocalProxy] --> G2[LocalGateway] & G3[DummyProvider]
    end
    subgraph W["worker"]
        W1[LocalProxy] --> W2["LocalWorker<br/>(+ RemoteGateway)"] & W3[DummyProvider]
    end
    subgraph R["repository"]
        R1[LocalProxy] --> R2[DummyRunner] & R3[LocalRepository]
    end
    subgraph P["proxy"]
        P1[LocalProxy] --> P2[RemoteGateway] & P3[RemoteRepository]
    end
    subgraph S["standalone"]
        S1[LocalProxy] --> S2["LocalWorker<br/>(no gateway)"] & S3[LocalRepository]
    end
```

- **Composite**: `LocalProxy` starts/stops both parts and merges their health; `run` / `provide` / procedure lookups delegate to the matching part.
- **Null objects**: `DummyProvider` / `DummyRunner` are always `available`, healthy and can't fail to start/stop; their operations throw `NotImplemented`.

## Flows

### Running a procedure

```mermaid
sequenceDiagram
    participant C as Caller
    participant LW as LocalWorker
    participant RG as RemoteGateway
    participant LG as LocalGateway (other server)
    participant WM as WorkerManager
    participant WB as WorkerBalancer
    participant RW as RemoteWorker
    participant EM as ExecutionManager

    C->>LW: run(request)
    alt exposed locally, or no gateway
        LW->>LW: find implementation (private → ProcedureNotFound)
        LW->>LW: trust check (non-public → RequestNotTrusted)
        LW->>LW: deserialize args if x-jitar-data-encoding = serialized
        LW->>EM: run(request)
        EM-->>LW: response (serialized again if request was)
    else not exposed here
        LW->>LW: serialize args, set encoding + trust key headers
        LW->>RG: run(request)
        RG->>LG: Remote.run (e.g. HTTP)
        LG->>WM: run(request)
        WM->>WB: balancer per FQN (none → ProcedureNotFound)
        WB->>RW: next available worker (none → NoWorkerAvailable)
        RW-->>LW: response via Remote
        LW->>LW: deserialize result
    end
    LW-->>C: response
```

- The worker that **receives** a serialized request runs the same `LocalWorker.run` path on its own server.
- The **encoding header** is removed before execution, so procedures never see it.

### Worker registration and reporting

```mermaid
sequenceDiagram
    participant LW as LocalWorker
    participant RG as RemoteGateway
    participant S as Server (gateway side)
    participant LG as LocalGateway
    participant WM as WorkerManager
    participant RW as RemoteWorker

    LW->>RG: start(), addWorker(this)
    RG->>S: Remote.addWorker(url, procedureNames, trustKey)
    S->>S: RemoteWorkerBuilder.build(...)
    S->>LG: addWorker(remoteWorker)
    LG->>LG: check trust key (InvalidTrustKey)
    LG->>RW: start() → connect, counts as first report
    LG->>WM: addWorker → UUID + add to balancer per procedure
    WM-->>LW: id

    loop every reportInterval (task "worker report")
        LW->>RG: reportWorker(id, state, trustKey)
        RG->>LG: reportWorker → RW.reportState(state)
        alt UnknownWorker (NotFound)
            LW->>RG: addWorker(this) again, then report
        end
    end

    loop every monitorInterval (task "worker monitor")
        WM->>RW: updateState() (time since last report)
        alt STOPPED
            WM->>WM: removeWorker(id), drop empty balancers
            WM->>RW: stop() → disconnect
        end
    end
```

- **Stop**: `LocalWorker` removes itself from the gateway best-effort, then stops gateway, health and execution manager.
- **Self-healing**: a restarted gateway forgets workers; workers re-register on the `NotFound` from their next report.

## Key patterns

### Lifecycle via `StateManager`

```mermaid
stateDiagram-v2
    [*] --> stopped
    stopped --> starting: start(task)
    starting --> available: updateState() healthy
    starting --> unavailable: updateState() unhealthy
    starting --> stopped: task throws (rethrown)
    available --> unavailable: updateState()
    unavailable --> available: updateState()
    available --> stopping: stop(task)
    unavailable --> stopping: stop(task)
    stopping --> stopped: always (task error rethrown)
```

- Every service (except dummies) embeds a `StateManager` and passes its start/stop work as a `task`; `start` on a started service and `stop` on a stopped one are no-ops.
- **State from health**: `updateState()` maps `isHealthy()` to `available` / `unavailable` (`setAvailability`).
- **`ReportedStateManager`** (for `RemoteWorker`): state comes from reports; `update()` degrades to `unavailable` after 6 s and `stopped` after 18 s without a report (configurable).
- **Start rollback**: services with several dependencies (`LocalProxy`, `LocalGateway`, `LocalWorker`) stop what they started on failure, ignore stop errors, and rethrow the start error.
- **Stop all**: dependencies are stopped with `Promise.allSettled`; the first failure is rethrown.
- **Raw errors**: lifecycle errors are not wrapped per service; `@jitar/runtime` wraps once (`StartingServerFailed` / `StoppingServerFailed`).

### Local / Remote pairs over a `Remote`

```mermaid
flowchart LR
    RG[RemoteGateway] & RW[RemoteWorker] & RR[RemoteRepository] --> R["Remote<br/>(interface)"]
    RB["RemoteBuilder.build(url)"] --> R
    R -. implemented by .-> H["@jitar/http HttpRemote"]
```

- One `Remote` interface covers all remote calls (`run`, `provide`, worker management, health, connect/disconnect).
- Transport-agnostic: tests use `TestRemote`, production uses `HttpRemote`.

### Routing and balancing

```mermaid
flowchart LR
    REQ["request (fqn)"] --> WM[WorkerManager]
    WM -->|fqn| B1["WorkerBalancer<br/>domain/getUser"]
    WM -->|fqn| B2["WorkerBalancer<br/>domain/addUser"]
    B1 --> W1[worker A] & W2[worker B]
    B2 --> W2
```

- `WorkerManager` holds workers by id and **one `WorkerBalancer` per procedure FQN**; a balancer without workers is removed, so the procedure becomes not found.
- `WorkerBalancer` is **round-robin over available workers** only.
- Adding the same worker instance twice keeps its id (no duplicate registration).

### Request pooling (`RequestPool`)

```mermaid
stateDiagram-v2
    [*] --> created
    created --> started: start()
    started --> stopped: stop() — cancels queue
    stopped --> started: start()
```

- A `Runner` decorator: queues requests and runs at most `size` (default 20) at once.
- Requests in `created` wait for the first `start()`; in `stopped` they're rejected with `RequestCancelled`.

### Trust keys

- **Gateway**: `addWorker` / `reportWorker` / `removeWorker` require the gateway's key (when set); checked before any lookup → `InvalidTrustKey`.
- **Worker**: non-public procedures require the `x-jitar-trust-key` header to match the worker's key → `RequestNotTrusted`; private procedures are reported as not found.
- **Optional by design**: without a key, gateway and worker trust everything.
- `TrustKeyComparer` compares every character (no early exit); hand-written because `node:crypto` isn't browser-safe.

### Error handling

| Error | Base (`@jitar/errors`) | Thrown by |
| --- | --- | --- |
| `InvalidPoolSize`, `RequestCancelled` | `ServerError` | `RequestPool` |
| `NoWorkerAvailable` | `ServerError` | `WorkerBalancer` |
| `UnknownWorker` | `NotFound` | `WorkerManager` (drives re-registration) |
| `InvalidTrustKey` | `Unauthorized` | `LocalGateway` |
| `RequestNotTrusted` | `Unauthorized` | `LocalWorker` |
| `ProcedureNotFound` | from `@jitar/execution` | `WorkerManager`, `LocalWorker` |
| `NotImplemented` | — | dummies, `RemoteGateway` procedure lookups |

- Errors extend HTTP-like base classes, so transports can map them to status codes.
- One class per failure, co-located in `<role>/errors/`; relevant values exposed via getters.

### Conventions in code

- **Configuration object** per service constructor (`type Configuration = { readonly … }`); helpers (`WorkerManager`, `RequestPool`, `ReportedStateManager`, `RemoteWorkerBuilder`) take plain parameters.
- **Dependencies injected**: health, schedule, execution, sourcing managers and serializer come from the runtime; services create only their own `StateManager` / `TrustKeyComparer`.
- **`#private` fields + getters**, `readonly` where possible.
- **Constants as `as const` objects** with a derived union type (`States`/`State`, `PoolStates`, `HeaderKeys`, `DataEncodings`).
- **Scheduled work** (worker reports, gateway monitoring) runs as named tasks of the `ScheduleManager` from `@jitar/scheduling`. A task is only created when it needs to run (`WorkerManager.start()` creates `worker monitor`, a `LocalWorker` creates `worker report` after registering) and removed when it stops (`WorkerManager.stop()`, deregistering), which waits for a running execution.

## Design decisions

- **Uniform server shape** — every server is a `LocalProxy` with a runner and a provider; dummies fill unused roles instead of optional checks.
- **Transport inversion** — services depend on the `Remote` interface; `@jitar/http` plugs in.
- **Heartbeat-based liveness** — remote worker state degrades from missing reports, no explicit stop message needed; registration counts as the first report.
- **Self-healing registration** — workers re-register when the gateway forgets them (`NotFound`).
- **Serialization at the worker edge** — only `LocalWorker` (de)serializes, signalled by the `x-jitar-data-encoding` header; gateways pass data through untouched.
- **Browser-safe** — no `node:*` imports (`globalThis.crypto.randomUUID`, hand-written key comparison).
- **Always end `stopped`** — a failed start or stop leaves the service restartable.
- **Optional trust keys** — open by default for local/example setups; security is opt-in via configuration.
