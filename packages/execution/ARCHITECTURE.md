
# @jitar/execution — Architecture

High-level architecture of the execution package. For conventions and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Holds the **in-memory execution model** of a Jitar application: segments, classes, procedures and their versioned implementations.
- **Runs procedures** locally: resolves the implementation for a `Request`, builds the call arguments, calls the function and wraps the outcome in a `Response`.
- Provides the **shared vocabulary** used across the runtime: `Request` / `Response`, `Runner`, `Version`, access levels, run modes, status codes, and errors that map to status codes.
- Private package (not published); exposed to applications through the `jitar` umbrella package.

## Context

```mermaid
flowchart LR
    subgraph Producers["Model producers"]
        BUILD["@jitar/build<br/>generates &lt;segment&gt;.segment.js"]
        SEGF[(segment files)]
    end

    subgraph Consumers
        RT["@jitar/runtime<br/>ServerBuilder, ClientBuilder,<br/>Runtime (__run), ExecutionClassResolver"]
        SV["@jitar/services<br/>LocalWorker, gateways, proxy"]
        HTTP["@jitar/http<br/>HttpServer, HttpRemote"]
        MW["@jitar/middleware<br/>Middleware, NextHandler"]
        JIT["jitar<br/>re-exports model classes"]
    end

    subgraph EXEC["@jitar/execution"]
        EM[ExecutionManager]
        MOD[Models]
        UT[Utils]
    end

    subgraph Dependencies
        ER["@jitar/errors<br/>BadRequest, NotFound, ..."]
        SO["@jitar/sourcing<br/>ModuleImporter"]
    end

    BUILD -- "AccessLevels, VersionParser" --> EXEC
    BUILD --> SEGF
    SEGF -- "new Segment(...)" --> JIT --> MOD
    EM -- import --> SEGF

    RT --> EM
    SV --> EM
    HTTP --> MOD & UT
    MW --> MOD

    EM --> SO
    MOD & UT --> ER
```

- **Build time**: `@jitar/build` uses `AccessLevels` and `VersionParser` to validate segment configuration, then generates segment files that construct the model (`Segment`, `Procedure`, `Implementation`, `Version`, `*Parameter`) via `jitar`.
- **Run time**: `@jitar/runtime` creates the `ExecutionManager` (server: from segment filenames; client: from already-imported `Segment` instances) and always adds the built-in `@jitar` segment (`jitarSegment`, which registers the errors of this package and `@jitar/errors` as serializable classes).
- **Transport**: `Request` / `Response` / `Runner` are the contract between workers, gateways, middleware and HTTP.

## Layered structure

```mermaid
flowchart TB
    subgraph Entry["Entry point"]
        EM["ExecutionManager<br/>implements Runner"]
    end

    subgraph Models["models/ — domain + messages"]
        APP[Application]
        SEG[Segment]
        CLS[Class]
        PRC[Procedure]
        IMP[Implementation]
        VER[Version]
        PAR["Parameter hierarchy"]
        REQ[Request]
        RES[Response]
    end

    subgraph Utils["utils/ — stateless services"]
        AC[ArgumentConstructor]
        EC[ErrorConverter]
        VP[VersionParser]
    end

    subgraph Shared["shared"]
        DEF["definitions/<br/>AccessLevels, RunModes, StatusCodes"]
        INT["interfaces/<br/>Runner"]
        ERR["errors/"]
    end

    EM --> APP --> SEG --> CLS & PRC
    PRC --> IMP --> VER & PAR
    EM --> AC & EC
    EM -. uses .-> REQ & RES
    AC --> PAR
    VP --> VER

    Models -.-> Shared
    Utils -.-> Shared
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/ExecutionManager.ts` | Lifecycle, segment loading, lookups, running procedures |
| Models | `src/models/` | Domain model (segment → procedure → implementation) and request/response messages |
| Utils | `src/utils/` | Stateless helpers: argument extraction, error ↔ status conversion, version parsing |
| Definitions | `src/definitions/` | `as const` constant objects with derived union types |
| Interfaces | `src/interfaces/` | `Runner` contract (`run(request): Promise<Response>`) |
| Errors | `src/errors/` | One class per failure, extending a status-bearing base from `@jitar/errors` |

- **Flat, single entry**: one barrel (`src/index.ts`), grouped by category. No sub-barrels.
- **Internal-only types**: `Application`, `Parameter`, `DestructuredParameter`, `InvalidSegment`, `UnsupportedParameterType` and the lifecycle errors are not exported.
- **Tests mirror `src/`** (`test/models`, `test/utils`, `test/ExecutionManager.spec.ts`), each with its own `fixtures/` barrel.

## Domain model

```mermaid
classDiagram
    class Application {
        segments: Segment[] keyed by id
        addSegment(segment)
        getClass(fqn) / getClassByImplementation(fn)
        getProcedure(fqn)
        getExposedProcedureNames()
        hasExposedProcedure(fqn)
    }
    class Segment {
        id
        addClass(clazz) this
        addProcedure(procedure) this
        getExposedProcedures()
    }
    class Class {
        fqn
        implementation: Function
    }
    class Procedure {
        fqn
        public / protected
        addImplementation(impl) this
        getImplementation(version)
    }
    class Implementation {
        version: Version
        access: AccessLevel
        parameters: Parameter[]
        executable: Function
    }
    class Version {
        major, minor, patch
        equals / greater / less
    }
    class Parameter {
        <<abstract>>
        name
        isOptional
    }
    class NamedParameter
    class DestructuredParameter {
        variables: Parameter[]
    }
    class ArrayParameter
    class ObjectParameter

    Application *-- Segment
    Segment *-- Class
    Segment *-- Procedure
    Procedure *-- Implementation : keyed by version
    Implementation --> Version
    Implementation *-- Parameter
    Parameter <|-- NamedParameter
    Parameter <|-- DestructuredParameter
    DestructuredParameter <|-- ArrayParameter
    DestructuredParameter <|-- ObjectParameter
    DestructuredParameter o-- Parameter : variables
```

- **Maps as identity**: `Application` keys segments by `id`, `Segment` keys classes/procedures by `fqn`, `Procedure` keys implementations by `version.toString()`. Re-adding replaces in place, so loading the same segment twice is harmless.
- **First match wins**: the same FQN may exist in several segments; `getClass()` / `getProcedure()` return the first in insertion order. `hasExposedProcedure()` checks *all* segments.
- **Access is derived**: a `Procedure` is `public` / `protected` if *any* implementation is; "exposed" = public or protected.
- **Parameter tree** mirrors JavaScript parameter syntax: named, `[...]` array and `{...}` object destructuring, nested to any depth. Rest parameters are recognised by the `...` name prefix. `NamedParameter` / `ArrayParameter` / `ObjectParameter` carry no extra state; they exist as `instanceof` discriminators.
- **`Class`** links an FQN to a constructor, so the serializer can (de)serialize custom types (`ExecutionClassResolver` in `@jitar/runtime`).

### Messages

```mermaid
classDiagram
    class Request {
        fqn
        version: Version
        args: Map
        headers: Map
        mode: RunMode
        get/set/has/removeArgument()
        get/set/has/removeHeader()
    }
    class Response {
        status: number
        result: unknown (settable)
        headers: Map
        get/set/has/removeHeader()
    }
    class Runner {
        <<interface>>
        run(request) Promise~Response~
    }
    Runner ..> Request
    Runner ..> Response
```

- **Mutable on purpose**: middleware adds/removes headers and arguments, and may replace the response result.
- **Defensive copies**: constructors copy `args` / `headers` into new maps; header names are normalized to lower case on every access.
- **`Runner`** is the polymorphic seam implemented by `ExecutionManager`, workers, gateways, proxies and remotes.

## Pipelines

### Lifecycle and segment loading

```mermaid
sequenceDiagram
    participant C as Caller (Server/ClientBuilder, LocalWorker)
    participant EM as ExecutionManager
    participant MI as ModuleImporter
    participant APP as Application

    C->>EM: new ExecutionManager(moduleImporter, segmentFiles)
    C->>EM: addSegment(jitarSegment)
    EM->>EM: validate instanceof Segment
    EM->>APP: addSegment
    C->>EM: start()
    par each segment file
        EM->>MI: import(filename)
        MI-->>EM: module.default
        EM->>EM: validate instanceof Segment (InvalidSegment)
    end
    EM->>APP: addSegment(...) for all
    Note over EM: any error → StartingExecutionManagerFailed { cause }
    C->>EM: stop()
    EM->>APP: clearSegments()
```

- **All-or-nothing start**: all files are imported and validated (`Promise.all`) before any segment is added; on failure the application is unchanged.
- **Late loading**: `loadSegment(filename)` / `addSegment(segment)` can be called at any time.

### Running a procedure

```mermaid
flowchart TD
    R["run(request)"] --> P{"procedure for fqn?"}
    P -- no --> E1[throw ProcedureNotFound]
    P -- yes --> I{"implementation for version?<br/>(exact, else closest lower)"}
    I -- no --> E2[throw ImplementationNotFound]
    I -- yes --> A["ArgumentConstructor.extract(parameters, args)"]
    A -- invalid --> E3["throw MissingParameterValue /<br/>UnknownParameter / InvalidParameterValue"]
    A --> D{"mode === DRY?"}
    D -- yes --> OK0["Response(200, undefined)"]
    D -- no --> X["executable.call(request, ...args)"]
    X -- resolves --> OK["Response(200, result)"]
    X -- throws --> ERR["Response(ErrorConverter.toStatus(error), error)"]
```

- **Request as `this`**: the executable is called with the `Request` bound as `this`. Generated remote stubs pass `this` to `__run`, so headers (e.g. trust key, auth) propagate to downstream calls.
- **DRY run** validates the full resolution and argument extraction without executing.
- **No access control here**: `run()` also runs private procedures; `LocalWorker` (`@jitar/services`) enforces access and the trust key before calling it.

### Argument extraction (`ArgumentConstructor`)

```mermaid
flowchart TD
    S["args: Map&lt;name, value&gt;"] --> CP["copy args<br/>'*name' kept only if a top-level parameter 'name' exists"]
    CP --> L{for each parameter}
    L --> N{NamedParameter?}
    N -- yes --> NV["take args[name]<br/>missing & mandatory → MissingParameterValue<br/>bad rest type → InvalidParameterValue"]
    N -- no --> DP{DestructuredParameter?}
    DP -- no --> U[throw UnsupportedParameterType]
    DP -- yes --> REC["recurse into variables<br/>Array → values[], Object → record<br/>merge nested rest values"]
    NV & REC --> SP{"top-level rest?"}
    SP -- yes --> SPREAD["spread values into call args"]
    SP -- no --> PUSH["push value"]
    SPREAD & PUSH --> L
    L -- done --> LEFT{"args left over?"}
    LEFT -- yes --> UNK[throw UnknownParameter]
    LEFT -- no --> OUT["unknown[] (positional args)"]
```

- Converts **named** arguments (transport format) into **positional** arguments (JavaScript call), following JS destructuring semantics.
- Destructured variables are flat keys in the args map; a destructured level is either fully omitted (→ `undefined`) or must provide all its mandatory variables.
- Optional ancestors relax "mandatory" for an omitted level (`inOptionalParent`).
- Rest validation avoids `instanceof` on values, because deserialized values may have no prototype or come from another realm.

### Version resolution (`Procedure.getImplementation`)

```mermaid
flowchart LR
    V["requested 1.2.0"] --> EX{"exact '1.2.0'?"}
    EX -- yes --> R1[return it]
    EX -- no --> LO["highest version ≤ 1.2.0<br/>(e.g. 1.1.5, or 0.0.0)"]
    LO --> R2["return it / undefined"]
```

- `VersionParser` accepts `major[.minor[.patch]]`, defaults an empty string to `0.0.0`, and rejects unsafe integers (`InvalidVersionNumber`).

## Key patterns

### Execution errors vs. application errors

```mermaid
flowchart LR
    subgraph Thrown["Thrown to the caller (execution errors)"]
        T1[ProcedureNotFound]
        T2[ImplementationNotFound]
        T3["MissingParameterValue /<br/>UnknownParameter /<br/>InvalidParameterValue"]
        T4[InvalidSegment]
        T5["Starting/StoppingExecutionManagerFailed"]
    end
    subgraph Wrapped["Wrapped in Response (application errors)"]
        W1["any error thrown by<br/>the procedure itself"]
    end
    W1 --> EC["ErrorConverter.toStatus"] --> RS["Response(status, error)"]
```

- The split separates "the runtime could not run this" from "the procedure ran and failed".
- Thrown execution errors are still status-bearing (`BadRequest`, `NotFound`, `ServerError`), so callers higher up can convert them too.
- Lifecycle errors extend `Error` and wrap the original with `{ cause }`.

### Error ↔ status mapping (`ErrorConverter`)

```mermaid
flowchart LR
    subgraph ER["@jitar/errors"]
        BR[BadRequest]
        UA[Unauthorized]
        PR[PaymentRequired]
        FB[Forbidden]
        NF[NotFound]
        TP[Teapot]
        SE[ServerError]
        NI[NotImplemented]
    end
    BR <--> S400[400]
    UA <--> S401[401]
    PR <--> S402[402]
    FB <--> S403[403]
    NF <--> S404[404]
    TP <--> S418[418]
    SE <--> S500["500 (default)"]
    NI <--> S501[501]
```

- `toStatus(error)` is used by `ExecutionManager` to encode application errors; `fromStatus(status, message)` is used by `HttpRemote` to rebuild them on the calling side.
- Package errors pick the base class matching their status (e.g. `ProcedureNotFound extends NotFound`, `ProcedureNotAccessible extends Forbidden`), so the mapping works without knowing them.

### Fluent model construction

```mermaid
flowchart LR
    S["new Segment('user')"] --> AC[".addClass(new Class(fqn, User))"] --> AP[".addProcedure(<br/>new Procedure(fqn)<br/>.addImplementation(new Implementation(<br/>new Version(1,0,0), 'public', [params], fn)))"]
```

- `add*` methods return `this`; this is exactly the shape `@jitar/build` emits in `<segment>.segment.js` and the shape test fixtures use.

### Encapsulated value objects

- All state in `#private` fields, read through getters; mutation only through explicit methods (`add*`, `set*`, `remove*`, `clear*`).
- Collaborators are injected via the constructor (`ModuleImporter`, segment files); internal helpers are created in field initializers (`ArgumentConstructor`, `ErrorConverter`, `Application`).
- Utilities are stateless classes with a single responsibility (`extract`, `toStatus` / `fromStatus`, `parse`).

### Constants with derived types

- `AccessLevels`, `RunModes`, `StatusCodes` are `as const` objects; types are derived with `typeof X[keyof typeof X]`, keeping values and types in one place.

## Design decisions

- **Execution is local and transport-agnostic** — the package knows nothing about HTTP, workers or remoting; it only turns a `Request` into a `Response`. Distribution is layered on top through the `Runner` interface.
- **Access enforcement belongs to the caller** — `ExecutionManager` exposes all procedures (including private) via `getProcedure()` so `LocalWorker` can decide with full context (trust key, origin).
- **Validation before execution** — procedure, version and arguments are resolved first, which makes the DRY mode cheap and errors predictable.
- **Backward-compatible versioning** — callers requesting a newer version are served by the closest lower implementation.
- **`instanceof` as type discriminator** — segments and parameters are validated by class identity. Consequence: model instances must come from the same copy of this package (otherwise `InvalidSegment` / `UnsupportedParameterType`).
- **Idempotent registration** — maps keyed by id/fqn/version make repeated loading safe and keep lookups O(1) within a segment.
- **Minimal dependencies** — only `@jitar/errors` (status-bearing base errors) and `@jitar/sourcing` (`ModuleImporter` type).
