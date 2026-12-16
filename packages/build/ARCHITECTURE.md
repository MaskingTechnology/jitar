
# @jitar/build — Architecture

High-level architecture of the build package. For conventions and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Turns a Jitar application's **source** (ES modules + segment/resource JSON files) into **target** code that the Jitar runtime can distribute.
- Splits modules per segment and generates **remote stubs** so procedures can be called across segments.
- Emits one `<segment>.segment.js` definition per segment, which registers its classes and procedures with the runtime.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>BuildApp command"]
        VITE["@jitar/plugin-vite<br/>(via jitar)"]
    end

    subgraph BUILD["@jitar/build"]
        BM[BuildManager]
        BH[BuildHelper]
    end

    subgraph Dependencies
        AN["@jitar/analysis<br/>Parser, ES* models"]
        CO["@jitar/configuration<br/>RuntimeConfiguration"]
        EX["@jitar/execution<br/>AccessLevels, VersionParser"]
        LO["@jitar/logging<br/>Logger"]
        SO["@jitar/sourcing<br/>FileManager, Files patterns"]
    end

    CLI --> BM
    VITE --> BH
    BM --> AN & CO & LO & SO & EX
    BH --> AN & CO & SO & EX
```

- **BuildManager** — full build: reads the whole application and writes everything to the target folder (used by the CLI).
- **BuildHelper** — on-demand build: reads the application once, then generates the code of a single remote module or segment when asked (used by the Vite plugin during dev/bundling). Writes nothing.

## Layered structure

```mermaid
flowchart TB
    subgraph Entry["Entry points"]
        BM[BuildManager]
        BH[BuildHelper]
        PFM[ProjectFileManager]
    end

    subgraph Source["source/ — read & model"]
        AR[ApplicationReader]
        MR[ModuleReader]
        LR[LocationRewriter]
        RR[ResourceReader]
        SR[SegmentReader]
        ML[MemberLocator]
        APP[(Application)]
    end

    subgraph Target["target/ — generate & write"]
        AB[ApplicationBuilder]
        MB[ModuleBuilder]
        SB[SegmentBuilder]
        LG[LocalGenerator]
        RG[RemoteGenerator]
        SG[SegmentGenerator]
    end

    subgraph Shared["shared"]
        DEF[definitions/]
        UT["utils/<br/>FileHelper, IdGenerator"]
    end

    BM --> PFM
    BH --> PFM
    BM --> AR
    BM --> AB
    BH --> AR
    BH --> RG & SG

    AR --> MR --> LR
    AR --> RR
    AR --> SR --> ML
    AR --> APP

    AB --> MB --> LG & RG
    AB --> SB --> SG

    Source -.-> Shared
    Target -.-> Shared
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/*.ts` | Public API, wiring from `RuntimeConfiguration`, top-level error wrapping |
| Source | `src/source/` | Read files, parse ES modules, resolve segment definitions into an in-memory `Application` model |
| Target | `src/target/` | Generate code strings from the model; builders write them via the target `FileManager` |
| Shared | `src/definitions/`, `src/utils/` | Constants and path/ID helpers |
| Errors | `src/errors/`, `*/errors/` | One class per failure, co-located with the code that throws it |

- **One-way dependency**: `target` depends on `source` models; `source` never depends on `target`.
- **Barrel exports**: each feature folder has an `index.ts`; `source/index.ts` and `target/index.ts` define the layer's public surface. Only `BuildHelper` and `BuildManager` leave the package.
- **Feature folders mirror each other**: `source/{application,module,segment,resource}` ↔ `target/{application,module,segment}`. Tests mirror `src/` under `test/`.

## Domain model

The source layer produces an `Application` aggregate; everything downstream reads from it.

```mermaid
classDiagram
    class Application {
        repository: ModuleRepository
        resources: ResourcesList
        segmentation: Segmentation
    }
    class ModuleRepository {
        modules: Module[]
        get(filename)
    }
    class Module {
        filename
        model: ESModule
    }
    class ResourcesList {
        isResourceModule(filename)
    }
    class Segmentation {
        segments: Segment[]
        getSegment(name)
        getSegments(moduleFilename)
        getImplementationSegments(moduleFilename)
    }
    class Segment {
        name
        modules
        classes
        procedures
    }
    class SegmentModule {
        filename
        location
        imports
        segmented: boolean
    }
    class SegmentMember {
        id
        importKey
        fqn
    }
    class SegmentClass {
        model: ESClass
    }
    class SegmentImplementation {
        access
        version
        model: ESFunction
    }
    class SegmentProcedure {
        fqn
        implementations
    }

    Application *-- ModuleRepository
    Application *-- ResourcesList
    Application *-- Segmentation
    ModuleRepository *-- Module
    Segmentation *-- Segment
    Segment *-- SegmentModule
    Segment *-- SegmentClass
    Segment *-- SegmentProcedure
    SegmentModule o-- SegmentMember
    SegmentMember <|-- SegmentClass
    SegmentMember <|-- SegmentImplementation
    SegmentProcedure o-- SegmentImplementation
```

- **Two module notions**: `Module` (parsed source file, from `source/module`) vs. `SegmentModule` (a module's role inside one segment, from `source/segment`). Exported with `Segment*` prefixes to avoid name clashes.
- **Members**: a segment exposes either a `Class` (shared type) or an `Implementation` (a versioned procedure function). Procedures group implementations by FQN; one implementation per version.
- **`segmented` flag**: `true` for modules listed in the segment file; `false` for modules added only because a member is re-exported through them.
- **IDs**: `IdGenerator` gives each member a per-segment `$N` identifier, used as the import alias in the generated segment file.
- **FQN**: `<module location>/<name>`; the location is dropped for root modules, and a default export of an `index.js` uses the directory as the FQN.

## Pipelines

### Reading (shared by both entry points)

```mermaid
sequenceDiagram
    participant AR as ApplicationReader
    participant FM as FileManagers
    participant MR as ModuleReader
    participant RR as ResourceReader
    participant SR as SegmentReader
    participant ML as MemberLocator

    AR->>FM: filter source (with ignores), resource and segment files
    AR->>MR: readAll(moduleFiles)
    MR->>MR: parse + LocationRewriter (add .js / index.js)
    MR-->>AR: ModuleRepository
    AR->>RR: readAll(resourceFiles)
    RR-->>AR: ResourcesList
    AR->>SR: readAll(segmentFiles)
    loop each segment file
        SR->>SR: register modules from JSON
        SR->>ML: locate(module, importKey)
        ML-->>SR: declaration + re-export trace
        SR->>SR: validate (async, access, version, duplicates)
    end
    SR->>SR: validate implementations across segments
    SR-->>AR: Segmentation
    AR-->>AR: new Application(...)
```

- **Order matters**: modules are read first because `SegmentReader` resolves segment members against the `ModuleRepository`.
- **Parallel I/O**: each reader uses `Promise.all` over its files.
- **Fail early**: invalid configuration (non-async function, unknown access level, bad version, duplicate or conflicting implementation) is rejected while reading, so the error can point to the segment file.

### Full build (`BuildManager`)

```mermaid
sequenceDiagram
    participant BM as BuildManager
    participant AR as ApplicationReader
    participant AB as ApplicationBuilder
    participant MB as ModuleBuilder
    participant SB as SegmentBuilder
    participant T as Target FileManager

    Note over BM: build(configuration, logLevel?) creates the reader and builder for that configuration
    BM->>AR: read()
    AR-->>BM: Application
    BM->>AB: build(application)
    par modules
        AB->>MB: build(application)
        MB->>T: write common / segment / remote modules
    and segments
        AB->>SB: build(application)
        SB->>T: write <segment>.segment.js
    end
    Note over BM: any error is wrapped in BuildFailed
```

### On-demand build (`BuildHelper`)

```mermaid
flowchart TD
    A["generateModuleCode(filename, segmentNames)"] --> B{module in repository?}
    B -- no --> E1[throw ApplicationModuleNotFound]
    B -- yes --> C{"which of its procedures<br/>are in segmentNames?"}
    C -- "all, or it has none" --> O["undefined: use the original module"]
    C -- none --> R[RemoteGenerator]
    C -- some --> E3[throw MixedModule]

    S["generateSegmentCode(name)"] --> S1{segment exists?}
    S1 -- no --> E2[throw ApplicationSegmentNotFound]
    S1 -- yes --> SG[SegmentGenerator]
```

A full build writes a file per variant, because servers with different segments share the target folder. A client has a fixed set of segments, so it uses either the original module or the remote code. Imports keep referring to the original module, also in the segment code.

- `readApplication()` must be called first; otherwise `ApplicationNotRead` is thrown.
- The result is returned as a string instead of written.

## Key patterns

### Reader → Model → Generator → Builder

```mermaid
flowchart LR
    F[(files)] --> R["Reader<br/>async read / readAll"] --> M["Model<br/>immutable, # fields + getters"] --> G["Generator<br/>generate(): string"] --> B["Builder<br/>async build(application)"] --> T[(target files)]
```

- **Readers** (`source/*/Reader.ts`): async, I/O-bound, produce models, wrap errors per file.
- **Models** (`*/models/`): data holders with `#private` fields and getters; lookups as methods (`get…`, `has…`, `is…`).
- **Generators** (`target/*/…Generator.ts`): pure and synchronous; take models in the constructor and return code from `generate()`. Used by `BuildHelper` and the builders.
- **Builders** (`target/*/Builder.ts`): orchestrate generators per item, decide output filenames, write through the target `FileManager`.

### Module output fan-out

Only segments that contain **implementations** of a module cause it to be split (`Segmentation.getImplementationSegments`). Classes and re-export-only modules keep just the common output.

```mermaid
flowchart LR
    M["src: domain/getUser.ts"] --> C["domain/getUser.js<br/>(common)"]
    M --> S1["domain/getUser.user.js<br/>(segment 'user')"]
    M --> S2["domain/getUser.admin.js<br/>(segment 'admin')"]
    M --> R["domain/getUser.remote.js<br/>(remote stubs)"]
```

- **Common** — original module with application imports rewritten; overwrites the module's own filename.
- **Segment** (`<module>.<segment>.js`) — same code, but imports of procedures resolve to the segment's own copy where possible and to `.remote.js` otherwise.
- **Remote** (`<module>.remote.js`) — per implementation, an async function that calls `__run(fqn, version, args, this)`; private ones throw `ProcedureNotAccessible`. `__run` and `ProcedureNotAccessible` are provided by the runtime.
- **Segment file** (`<segment>.segment.js`) — imports runtime types from `jitar`, imports members as `$N` aliases, and exports `new Segment(...).addClass(...).addProcedure(...)`.

### Import/export rewriting (`LocalGenerator`)

```mermaid
flowchart TD
    I[import / export item] --> A{"has 'from' and is<br/>application module?"}
    A -- no --> K[keep as is]
    A -- yes --> B{resource module?}
    B -- yes --> RES[rewrite path only]
    B -- no --> N{namespace member?}
    N -- yes --> NS["whole-module rewrite<br/>(+ remote re-export for export *)"]
    N -- no --> SPLIT["split members into<br/>segment / remote / common"]
    SPLIT --> O1["from ./x.<segment>.js"]
    SPLIT --> O2["from ./x.remote.js"]
    SPLIT --> O3["from ./x.js"]
```

- Works on a **clone** of the parsed `ESModule`; rewritten statements replace the original via `splice`.
- One source statement can become up to three statements.
- Namespace imports of segmented modules are only supported as `export * from` (otherwise `SegmentedNamespaceNotSupported`).

### Re-export tracing (`MemberLocator`)

```mermaid
flowchart LR
    A["api/index.js<br/>export { getUser } from './user'"] --> B["api/user/index.js<br/>import { getUser } from './get'<br/>export { getUser }"] --> C["api/user/get.js<br/>export async function getUser"]
```

- Follows `export … from` and import-then-export chains until the declaration is found.
- Returns the declaration **and** the trace; `SegmentReader` adds every module in the trace to the segment (`segmented: false`) with the same access level.
- Detects loops (`CircularExport`) and missing exports/modules.

### Error handling

```mermaid
flowchart LR
    E1["InvalidVersion / FunctionNotAsync / ..."] --> E2[ReadingSegmentFailed] --> E3[BuildFailed]
    E4[SegmentedNamespaceNotSupported] --> E5[BuildingModuleFailed] --> E3
    E6[ReadingModuleFailed] --> E3
```

- One error class per failure, extending `Error` directly; messages carry the relevant filename/key.
- Each level wraps the underlying error with `{ cause }`, so the chain shows file → item → reason.
- Only `BuildManager` wraps into `BuildFailed`; `BuildHelper` surfaces errors unwrapped.

### File access

- `ProjectFileManager` bundles four `FileManager`s (source, target, resources, segments) plus build ignore patterns; created via the static factory `fromConfiguration`.
- All I/O goes through `@jitar/sourcing` `FileManager`, which allows tests to inject an in-memory file system (`test/fixtures/TestFileSystem.ts`).
- Path handling (relative/absolute, `.js` extension, sub-extensions, application vs. runtime module detection) is centralized in `FileHelper`.

## Design decisions

- **Separate read and generate phases** — the full model is built and validated before any output is produced; generation never fails on configuration errors.
- **String output via AST** — code is generated by building/cloning `@jitar/analysis` ES models and calling `toString()`, not by text templates (except small function bodies and the segment declaration expression).
- **Generators are stateless and side-effect free** — enables reuse by both the full build and on-demand generation.
- **Implementations are global** — an implementation may appear in several segments, but must have identical FQN, version, and access everywhere (`ConflictingImplementation`).
- **Stable names for anonymous defaults** — the declaring filename is used instead of the parser's position-based identifier.
- **Conservative defaults** — access `private`, version `0.0.0`.
