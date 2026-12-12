
# @jitar/middleware — Architecture

High-level architecture of the middleware package. For exports, conventions, error classes and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Runs every incoming **request** through an ordered **middleware chain** before it reaches the procedure runner, and returns the resulting **response**.
- Defines the `Middleware` contract (`handle(request, next)`) that application developers implement to inspect or change requests and responses.
- Loads middleware from **middleware files** (default exports) through an injected `ModuleImporter`, with an all-or-nothing start.
- Used by the Jitar runtime: every `Client` and `Server` in `@jitar/runtime` owns one `MiddlewareManager`.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CB["@jitar/runtime<br/>ClientBuilder"]
        SB["@jitar/runtime<br/>ServerBuilder"]
        CL["@jitar/runtime<br/>Client"]
        SV["@jitar/runtime<br/>Server"]
        RM["@jitar/runtime<br/>RunnerMiddleware"]
        JI["jitar<br/>lib.ts, client.ts"]
        APP["Application<br/>middleware classes"]
    end

    subgraph MW["@jitar/middleware"]
        MM[MiddlewareManager]
        MI[[Middleware]]
        NH[[NextHandler]]
    end

    subgraph Dependencies
        EX["@jitar/execution<br/>Request, Response, StatusCodes"]
        SO["@jitar/sourcing<br/>ModuleImporter (type)"]
    end

    CB -->|"creates + addMiddleware()"| MM
    SB -->|"creates with files"| MM
    CL & SV -->|"start() / stop() / handle()"| MM
    RM -.->|implements| MI
    APP -.->|implements| MI
    JI -.->|re-exports types| MI & NH
    MM --> EX
    MM -.-> SO
```

- **`ClientBuilder`** — creates a manager without middleware files and adds the middleware instances from the client configuration with `addMiddleware()`. Its `ModuleImporter` is a `RemoteSourcingManager`.
- **`ServerBuilder`** — creates a manager with the middleware filenames from the server configuration (extension assured), imported through its `SourcingManager`.
- **`Client` / `Server`** — start the manager during set-up, then add a `RunnerMiddleware` as the last link; stop it during tear-down and roll-back. Only external requests (`run()`) pass through `handle()`; `runInternal()` bypasses the chain.
- **Application developers** — only see the `Middleware` and `NextHandler` types, re-exported by the umbrella `jitar` package.
- **Browser-safe** — `MiddlewareManager` is reachable from `packages/jitar/src/client.ts` (via `ClientBuilder`), so it uses no Node.js APIs; file access is delegated to the injected `ModuleImporter`.
- **No third-party dependencies** — `@jitar/sourcing` is a type-only import.

## Structure

```mermaid
flowchart TB
    subgraph Entry["Entry"]
        IDX["index.ts"]
        MM[MiddlewareManager]
    end

    subgraph Contracts["interfaces/ & types/"]
        MI[[Middleware]]
        NH[[NextHandler]]
    end

    subgraph Defs["definitions/"]
        ST["States / State"]
    end

    subgraph Errors["errors/"]
        IM[InvalidMiddleware]
        IMM[InvalidMiddlewareModule]
        SMF[StartingMiddlewareManagerFailed]
        TMF[StoppingMiddlewareManagerFailed]
    end

    IDX --> MM & MI & NH & ST
    MM --> ST
    MM -.->|uses| MI & NH
    MI -.->|"next: NextHandler"| NH
    MM -.->|throws| Errors
```

| Component | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/index.ts` | Barrel; defines the public surface |
| Manager | `src/MiddlewareManager.ts` | Lifecycle, loading and validation, chain building and execution |
| Contracts | `src/interfaces/`, `src/types/` | `Middleware` interface and `NextHandler` function type |
| Definitions | `src/definitions/` | `States` const object + derived `State` type |
| Errors | `src/errors/` | Validation and lifecycle errors (internal) |

- **Flat package**: one orchestrating class; everything else is a type, a constant or an error.
- **Minimal public surface**: `States`, `State`, `Middleware`, `NextHandler` and `MiddlewareManager`. The error classes are not exported.
- **Tests mirror `src/`**: one spec (`test/MiddlewareManager.spec.ts`) plus fixtures under `test/fixtures/`.

## Middleware model

```mermaid
classDiagram
    class MiddlewareManager {
        -state: State
        -middlewares: Middleware[]
        -moduleImporter: ModuleImporter
        -middlewareFiles: string[]
        state
        start()
        stop()
        loadMiddleware(filename)
        addMiddleware(middleware)
        getMiddleware(type)
        clearMiddlewares()
        handle(request) Promise~Response~
    }
    class Middleware {
        <<interface>>
        handle(request, next) Promise~Response~
    }
    class NextHandler {
        <<type>>
    }
    class ModuleImporter {
        <<interface>>
        import(specifier) Promise~Module~
    }
    class RunnerMiddleware {
        handle(request, next)
    }

    MiddlewareManager o-- Middleware : ordered chain
    MiddlewareManager --> ModuleImporter : loads files
    Middleware ..> NextHandler : calls next()
    RunnerMiddleware ..|> Middleware
```

- **Ordered chain**: `#middlewares` is an array and its order is the execution order. `addMiddleware()` adds in call order; files loaded by `start()` keep the order given to the constructor; `loadMiddleware()` adds when its import completes, so overlapping (not awaited) calls are added in import-completion order.
- **Two sources of middleware**: instances added directly (`addMiddleware()`) and files loaded through the `ModuleImporter` (`start()` / `loadMiddleware()`), whose **default export** must be the middleware instance.
- **Valid middleware**: any value whose `handle` is a function (duck-typed, no class check).
- **Identity by type**: `getMiddleware(type)` returns the first middleware that is an `instanceof` the given class.
- **Terminal link**: in the runtime, the `RunnerMiddleware` added after start is last when installed and never calls `next()`; it hands the request to the `LocalWorker` (client) or `LocalProxy` (server). Its position is not enforced: whoever holds the manager can still append middleware after it, and those would never run.

## Lifecycles

### Manager states (`States`)

```mermaid
stateDiagram-v2
    [*] --> stopped
    stopped --> starting : start()
    starting --> started : all files loaded and valid
    starting --> stopped : failure / StartingMiddlewareManagerFailed
    started --> stopping : stop()
    stopping --> stopped : middleware cleared
    stopping --> started : failure / StoppingMiddlewareManagerFailed
```

- **Guards, not errors**: `start()` returns without doing anything unless the state is `stopped`; `stop()` unless it is `started`.
- **Shared running start**: a `start()` while `starting` returns the running start (`#starting`), so it settles only when loading has finished, with the same result or error. `stop()` never awaits, so it has no `stopping` window to share.
- **Roll back on failure**: the state returns to where it was before the call, and the cause is wrapped in the lifecycle error.
- **`handle()` ignores the state**: the chain runs in any state; guarding requests is left to the caller (`Server.run()` checks its own state, `Client.run()` does not).

### Start (`start()`)

```mermaid
sequenceDiagram
    participant RT as Client / Server
    participant MM as MiddlewareManager
    participant MI as ModuleImporter

    RT->>MM: start()
    MM->>MM: state = starting
    par each middleware file
        MM->>MI: import(filename)
        MI-->>MM: module
        MM->>MM: validate module.default
    end
    alt all valid
        MM->>MM: push all to #middlewares
        MM->>MM: state = started
    else any failure
        MM->>MM: state = stopped
        MM-->>RT: throw StartingMiddlewareManagerFailed
    end
    RT->>MM: addMiddleware(RunnerMiddleware)
```

- **Parallel loading**: files are imported with `Promise.all`; their order in the chain still follows the order of `middlewareFiles`.
- **All-or-nothing**: nothing is added until every file is loaded and valid, so a failed start leaves the chain as it was.
- **Kept on failure**: middleware added with `addMiddleware()` before `start()` stays in the chain.

### Request handling (`handle()`)

```mermaid
sequenceDiagram
    participant RT as Client / Server
    participant MM as MiddlewareManager
    participant M1 as Middleware 1
    participant M2 as Middleware 2
    participant RN as RunnerMiddleware

    RT->>MM: handle(request)
    MM->>MM: build NextHandler chain
    MM->>M1: handle(request, next)
    M1->>M2: next()
    M2->>RN: next()
    RN-->>M2: Response
    M2-->>M1: Response
    M1-->>MM: Response
    MM-->>RT: Response
```

- **Onion model**: each middleware works on the request before `next()` and on the response after it; it may also return a response without calling `next()`.
- **Chain per request**: `#getNextHandler(request, index)` builds the closures from the current `#middlewares` on every `handle()` call, so changes to the chain apply to the next request.
- **Default response**: when the chain runs out (no middleware, or the last one calls `next()`), `next()` resolves to `new Response(StatusCodes.OK)`.
- **No error handling**: a rejected middleware rejects `handle()`; the `Client` / `Server` decides how to report it.

## Key patterns

### Chain of responsibility (`MiddlewareManager.#getNextHandler`)

```mermaid
flowchart LR
    R[request] --> H0["NextHandler 0<br/>middlewares[0].handle"] --> H1["NextHandler 1<br/>middlewares[1].handle"] --> HN["NextHandler n<br/>middlewares[n].handle"] --> D["default<br/>Response(OK)"]
```

- Each `NextHandler` is a closure over the request and the handler of the next index; the recursion ends in the default handler.
- The request object is shared by the whole chain; middleware communicate through it (for example headers).

### Injected module loading

- **`ModuleImporter` seam**: the manager never resolves paths or reads files; the runtime injects a `SourcingManager` (server, local files) or `RemoteSourcingManager` (client, over HTTP).
- **Default export convention**: a middleware file exports an instance, not a class, as its default export.

### State constants

- `States` is an `as const` object with a derived `State` union type.
- `#private` fields with a `state` getter; the constructor dependencies are `readonly`.

### Error handling

```mermaid
flowchart LR
    MNL["ModuleNotLoaded<br/>(@jitar/sourcing)"] --> SMF[StartingMiddlewareManagerFailed]
    IMM[InvalidMiddlewareModule] --> SMF
    CE["(any error)"] --> TMF[StoppingMiddlewareManagerFailed]
    IM[InvalidMiddleware]
```

- **Validation errors**: `InvalidMiddleware` from `addMiddleware()`; `InvalidMiddlewareModule` (names the file) when a loaded module has no valid default export.
- **Lifecycle errors**: `start()` and `stop()` wrap any failure with `{ cause }`, so the chain shows the failing file and reason.
- **Unwrapped outside the lifecycle**: `loadMiddleware()` and `addMiddleware()` throw their errors directly.
- **Plain `Error` subclasses**: all errors occur while the runtime is configured or started and never reach the caller of a procedure, so none extends a base error from `@jitar/errors`.
- **Unreachable stop failure**: `clearMiddlewares()` cannot throw, so the `StoppingMiddlewareManagerFailed` path is currently not reached (the spec notes this).

## Testing approach

```mermaid
flowchart LR
    MOD["modules.fixture<br/>filename → module"] --> IMP["moduleImporter.fixture<br/>MockModuleImporter"]
    MW["middlewares.fixture<br/>First, Second, Third, Failing"] --> MOD
    IMP --> MGR["middlewareManagers.fixture<br/>one manager per scenario"]
    MW --> MGR
    MGR --> SPEC[MiddlewareManager.spec.ts]
```

- **`MockModuleImporter`** replaces the `ModuleImporter` seam with an in-memory map; unknown files throw `ModuleNotLoaded`, like the real importer.
- **One manager per state-changing scenario**: starting, stopping, loading, adding and clearing mutate the manager, so most fixtures are used by a single test.
- **Observable chain**: fixture middleware set request headers and prepend to `response.result`, so a test can assert both the order and the onion behaviour (`'123'`).

## Design decisions

- **All-or-nothing start** — every file is loaded and validated before any is added; a failed start leaves the chain unchanged and the manager `stopped`.
- **One-shot lifecycle** — `start()` and `stop()` follow the `Client` / `Server` lifecycle once; a concurrent `start()` waits for the running one instead of returning early. `stop()` is a clean-up that clears **all** middleware (including directly added ones and the `RunnerMiddleware`); restarting a stopped manager is not supported, even though the guards allow it.
- **Duck-typed validation** — checking that `handle` is a function accepts any object shape, including plain objects; `InvalidMiddlewareModule` names the file so a developer with several middleware files knows which one is wrong.
- **Importer injection** — middleware files are loaded through the injected `ModuleImporter`, so the package has no file-system code; the client injects a `RemoteSourcingManager`, the server a `SourcingManager`.
- **Runtime management API** — `loadMiddleware()`, `getMiddleware()` and `clearMiddlewares()` are public on purpose, for managing middleware at runtime in the future, although no other package calls them yet.
