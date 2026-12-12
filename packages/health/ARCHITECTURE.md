
# @jitar/health — Architecture

High-level architecture of the health package. For exports, error classes, conventions and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Decides whether a Jitar **service** is healthy by running its **health checks** and combining their results.
- Defines the `HealthCheck` contract (`name`, optional `timeout`, `isHealthy()`) that application developers implement.
- Loads health checks from **health check files** (default exports) through an injected `ModuleImporter`, with an all-or-nothing start.
- Never throws while evaluating: a failing, throwing or timed out check counts as **unhealthy** (`false`).
- Used by the Jitar runtime: every `Server` and `Client` built by `@jitar/runtime` has one `HealthManager`, owned by its local service(s) in `@jitar/services`.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CB["@jitar/runtime<br/>ClientBuilder"]
        SB["@jitar/runtime<br/>ServerBuilder"]
        LS["@jitar/services<br/>LocalGateway, LocalWorker, LocalRepository"]
        JI["jitar<br/>lib.ts"]
        APP["Application<br/>health check files"]
    end

    subgraph HE["@jitar/health"]
        HM[HealthManager]
        HC[[HealthCheck]]
        ST["States / State"]
    end

    subgraph Dependencies
        SO["@jitar/sourcing<br/>ModuleImporter (type)"]
    end

    CB -->|"creates (no files)"| HM
    SB -->|"creates with files"| HM
    LS -->|"start() / stop()<br/>isHealthy() / getHealth()"| HM
    APP -.->|implements| HC
    JI -.->|re-exports type| HC
    HM -.->|loads with| SO
```

- **`ServerBuilder`** — creates one manager per server with the `healthChecks` filenames from the service configuration (extension assured), imported through its `SourcingManager`, and passes it to the local service(s) it builds.
- **`ClientBuilder`** — creates a manager without health check files, with a `RemoteSourcingManager` as `ModuleImporter`, for the client's `LocalWorker`. It adds no checks, so a client worker is always healthy.
- **Local services** — `LocalGateway`, `LocalWorker` and `LocalRepository` receive the manager as a type-only dependency. They start and stop it with their own lifecycle, delegate `isHealthy()` / `getHealth()` to it, and use `isHealthy()` in `updateState()` to set their availability.
- **Application developers** — only see the `HealthCheck` type, re-exported by the umbrella `jitar` package.
- **Browser-safe** — `HealthManager` is reachable from `packages/jitar/src/client.ts` (via `ClientBuilder`), so it uses no Node.js APIs; file access is delegated to the injected `ModuleImporter`, and timeouts use the global `setTimeout`.
- **No third-party dependencies** — `@jitar/sourcing` is a type-only import.

### Where health surfaces

```mermaid
flowchart LR
    HTTP["@jitar/http<br/>GET /health, /health/status"] --> SV["@jitar/runtime<br/>Server"] --> PX["@jitar/services<br/>LocalProxy"] --> LS["Local service<br/>isHealthy() / getHealth()"] --> HM[HealthManager]
    WR["LocalWorker<br/>report task"] -->|"updateState()"| LS
```

- **On request** — the HTTP server exposes `getHealth()` at `/health` and `isHealthy()` at `/health/status`; a `LocalProxy` combines the results of its provider and runner.
- **On start** — every local service calls `updateState()` after starting, which sets its availability from `isHealthy()`.
- **Periodically** — a `LocalWorker` registered at a gateway evaluates its health on every report, so health checks run repeatedly during the life of a worker.

## Structure

```mermaid
flowchart TB
    subgraph Entry["Entry"]
        IDX["index.ts"]
        HM[HealthManager]
    end

    subgraph Contracts["interfaces/"]
        HC[[HealthCheck]]
    end

    subgraph Defs["definitions/"]
        ST["States / State"]
    end

    subgraph Errors["errors/"]
        IHC[InvalidHealthCheck]
        IHM[InvalidHealthCheckModule]
        SHF[StartingHealthManagerFailed]
        THF[StoppingHealthManagerFailed]
    end

    IDX --> HM & HC & ST
    HM --> ST
    HM -.->|uses| HC
    HM -.->|throws| Errors
```

| Component | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/index.ts` | Barrel; defines the public surface |
| Manager | `src/HealthManager.ts` | Lifecycle, loading and validation, execution with timeouts, result aggregation |
| Contracts | `src/interfaces/` | `HealthCheck` interface |
| Definitions | `src/definitions/` | `States` const object + derived `State` type |
| Errors | `src/errors/` | Validation and lifecycle errors (internal) |

- **Flat package**: one orchestrating class; everything else is a type, a constant or an error.
- **Minimal public surface**: `States`, `State`, `HealthCheck` (type-only) and `HealthManager`. The error classes are not exported.
- **Tests mirror `src/`**: one spec (`test/HealthManager.spec.ts`) plus fixtures under `test/fixtures/`.

## Health model

```mermaid
classDiagram
    class HealthManager {
        -state: State
        -starting: Promise~void~
        -healthChecks: Map~string, HealthCheck~
        -moduleImporter: ModuleImporter
        -healthCheckFiles: string[]
        state
        start()
        stop()
        loadHealthCheck(filename)
        addHealthCheck(healthCheck)
        clearHealthChecks()
        isHealthy() Promise~boolean~
        getHealth() Promise~Map~
    }
    class HealthCheck {
        <<interface>>
        name: string
        timeout?: number
        isHealthy() Promise~boolean~
    }
    class ModuleImporter {
        <<interface>>
        import(specifier) Promise~Module~
    }

    HealthManager o-- HealthCheck : keyed by name
    HealthManager --> ModuleImporter : loads files
```

- **Identity by name**: checks are stored in a `Map` keyed by `name`; registering a check with an existing name replaces the earlier one.
- **Two sources of checks**: instances added directly (`addHealthCheck()`) and files loaded through the `ModuleImporter` (`start()` / `loadHealthCheck()`), whose **default export** must be the health check instance.
- **Valid health check**: any value whose `isHealthy` is a function and whose `name` is a string (duck-typed, no class check). `timeout` is not validated.
- **Read-only contract**: `name` and `timeout` are `readonly` properties, so a check can be a class with getters, a class with `readonly` fields or a plain object.
- **Optional timeout**: `timeout` is in milliseconds; when it is left out (or `undefined`) the check has no time limit.
- **Two results**: `isHealthy()` gives one overall `boolean`; `getHealth()` gives a `Map<string, boolean>` with the result per check name.

## Lifecycles

### Manager states (`States`)

```mermaid
stateDiagram-v2
    [*] --> stopped
    stopped --> starting : start()
    starting --> started : all files loaded and valid
    starting --> stopped : failure / StartingHealthManagerFailed
    started --> stopping : stop()
    stopping --> stopped : health checks cleared
    stopping --> started : failure / StoppingHealthManagerFailed
```

- **Guards, not errors**: `start()` returns without doing anything unless the state is `stopped`; `stop()` unless it is `started`.
- **Shared running start**: a `start()` while `starting` returns the running start (`#starting`), so it settles only when loading has finished, with the same result or error. `stop()` never awaits, so it has no `stopping` window to share.
- **Roll back on failure**: the state returns to where it was before the call, and the cause is wrapped in the lifecycle error.
- **Evaluation ignores the state**: `isHealthy()` and `getHealth()` run the registered checks in any state; the services decide when to ask.

### Start (`start()`)

```mermaid
sequenceDiagram
    participant LS as Local service
    participant HM as HealthManager
    participant MI as ModuleImporter

    LS->>HM: start()
    HM->>HM: state = starting
    par each health check file
        HM->>MI: import(filename)
        MI-->>HM: module
        HM->>HM: validate module.default
    end
    alt all valid
        HM->>HM: set all in #healthChecks
        HM->>HM: state = started
    else any failure
        HM->>HM: state = stopped
        HM-->>LS: throw StartingHealthManagerFailed
    end
```

- **Parallel loading**: files are imported with `Promise.all`.
- **All-or-nothing**: nothing is registered until every file is loaded and valid, so a failed start leaves the registered checks as they were.
- **Kept on failure**: checks added with `addHealthCheck()` before `start()` stay registered.
- **Shared manager**: in standalone mode one manager is shared by the `LocalRepository` and the `LocalWorker`, which the `LocalProxy` starts in parallel; the shared running start makes both wait for the same load.

### Evaluation (`isHealthy()` / `getHealth()`)

```mermaid
flowchart TD
    A["isHealthy() / getHealth()"] --> B["run every check in parallel<br/>#executeHealthCheck"]
    B --> C{timeout defined?}
    C -- no --> D["result of isHealthy()"]
    C -- yes --> E["Promise.race(isHealthy(), timer → false)<br/>clear timer when settled"]
    D & E --> F{"isHealthy() or getHealth()?"}
    F -- isHealthy --> G{"all true?<br/>(a rejection → false)"}
    G -- yes --> H[true]
    G -- no --> I[false]
    F -- getHealth --> J["Map name → result<br/>(a rejection → false)"]
```

- **Parallel execution**: all checks run at the same time with `Promise.all`; a full evaluation waits for the slowest check or its timeout, while `isHealthy()` returns `false` as soon as a check rejects.
- **Empty is healthy**: without checks `isHealthy()` returns `true` and `getHealth()` an empty `Map`.
- **No cancellation**: a timed out check counts as `false`, but its `isHealthy()` keeps running in the background; only the timer is cleaned up.

## Key patterns

### Timeout race (`HealthManager.#executeHealthCheck`)

```mermaid
flowchart LR
    HC["healthCheck.isHealthy()"] --> R{Promise.race}
    T["setTimeout(timeout)<br/>resolves false"] --> R
    R --> RES[result] --> CL["finally: clearTimeout"]
```

- The timer resolves (never rejects) to `false`, so a slow check is reported as unhealthy, not as an error.
- `finally` clears the timer whichever side wins, so a finished check leaves no pending timer that keeps the event loop alive between periodic evaluations.

### Injected module loading

- **`ModuleImporter` seam**: the manager never resolves paths or reads files; the runtime injects a `SourcingManager` (server, local files) or `RemoteSourcingManager` (client, over HTTP).
- **Default export convention**: a health check file exports an instance, not a class, as its default export.

### State constants

- `States` is an `as const` object with a derived `State` union type.
- `#private` fields with a `state` getter; the constructor dependencies and the check map are `readonly`.

### Error handling

```mermaid
flowchart LR
    MNL["ModuleNotLoaded<br/>(@jitar/sourcing)"] --> SHF[StartingHealthManagerFailed]
    IHM[InvalidHealthCheckModule] --> SHF
    CE["(any error)"] --> THF[StoppingHealthManagerFailed]
    IHC[InvalidHealthCheck]
```

- **Validation errors**: `InvalidHealthCheck` from `addHealthCheck()`; `InvalidHealthCheckModule` (names the file) when a loaded module has no valid default export.
- **Lifecycle errors**: `start()` and `stop()` wrap any failure with `{ cause }`, so the chain shows the failing file and reason.
- **Unwrapped outside the lifecycle**: `loadHealthCheck()` and `addHealthCheck()` throw their errors directly.
- **Swallowed during evaluation**: errors of a health check never leave `isHealthy()` or `getHealth()`; they become `false`.
- **Plain `Error` subclasses**: all errors occur while the service is configured or started and never reach the caller of a procedure, so none extends a base error from `@jitar/errors`.

## Testing approach

```mermaid
flowchart LR
    HC["healthChecks.fixture<br/>Good, Bad, Error, TimedOut, InTime, ..."] --> MOD["modules.fixture<br/>filename → module"]
    MOD --> IMP["moduleImporter.fixture<br/>MockModuleImporter"]
    IMP --> MGR["healthManagers.fixture<br/>one manager per scenario"]
    HC --> MGR
    MGR --> SPEC[HealthManager.spec.ts]
    RES["healthResults.fixture<br/>expected Maps"] --> SPEC
```

- **`MockModuleImporter`** replaces the `ModuleImporter` seam with an in-memory map; unknown files throw `ModuleNotLoaded`, like the real importer.
- **Fake timers**: the spec runs on `vi.useFakeTimers()`, so the timeout checks advance time explicitly and the test can assert that no timer is left pending.
- **Failing subclass**: `TestHealthManager` overrides `clearHealthChecks()` to throw, which makes the `stop()` roll-back testable.
- **Factories per scenario**: `HEALTH_MANAGERS` holds functions, not instances, because the lifecycle is one-shot and checks can be added; every test builds its own manager.

## Design decisions

- **Failures are unhealthy, not errors** — evaluation never throws; a throwing check is reported as `false`, so callers always get a result to set the availability with.
- **Timeout via `Promise.race`** — a check with a `timeout` races a timer that resolves to `false`, so a slow check counts as unhealthy. The timer is always cleared, because services evaluate their health periodically and a leftover timer would keep the event loop alive.
- **All-or-nothing start** — every file is loaded and validated before any is registered; a failed start leaves the checks unchanged and the manager `stopped`.
- **One-shot lifecycle** — `start()` and `stop()` follow the service lifecycle once; a concurrent `start()` waits for the running one, which a shared manager in standalone mode needs. `stop()` is a clean-up that clears **all** checks (including directly added ones); restarting a stopped manager is not supported, even though the guards allow it.
- **Duck-typed validation** — checking `isHealthy` and `name` accepts any object shape, including plain objects; `InvalidHealthCheckModule` names the file so a developer with several health check files knows which one is wrong. Same approach as `MiddlewareManager` in `@jitar/middleware`.
- **Importer injection** — health check files are loaded through the injected `ModuleImporter`, so the package has no file-system code and runs in the browser as well as on Node.js.
- **Exported states** — `States` and `State` are exported although no other package uses them yet, for symmetry with `@jitar/middleware`, so other packages can check the manager state without importing from `src/`.
- **Internal errors** — the error classes are not exported, because no other package handles them specifically; start and stop failures reach `@jitar/services` as plain start-up and shut-down failures of the service.
