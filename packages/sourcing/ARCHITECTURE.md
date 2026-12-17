
# @jitar/sourcing — Architecture

High-level architecture of the sourcing package. For conventions, commands and test details, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Gives the rest of Jitar **one controlled way** to access application files and modules.
- **File sourcing** — glob, check, read and write files below a root path.
- **Module sourcing** — load ES modules with a dynamic `import()`.
- **Sandboxing** — every path is resolved against, and validated to stay inside, the root. Error messages never leak absolute paths.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>StartServer"]
        RT["@jitar/runtime<br/>ServerBuilder, ClientBuilder,<br/>Server, ResourceManager"]
        SV["@jitar/services<br/>LocalRepository, Remote, ..."]
        EX["@jitar/execution<br/>ExecutionManager"]
        MW["@jitar/middleware<br/>MiddlewareManager"]
        HE["@jitar/health<br/>HealthManager"]
        BU["@jitar/build<br/>readers, builders"]
        CO["@jitar/configuration<br/>ConfigurationManager"]
        HT["@jitar/http<br/>HttpRemote"]
    end

    subgraph SOURCING["@jitar/sourcing"]
        SM[SourcingManager]
        FM[FileManager]
        F[File]
        MI[[ModuleImporter]]
    end

    subgraph Dependencies
        ER["@jitar/errors<br/>NotFound, Forbidden, ServerError"]
        GL[glob]
        MT[mime-types]
        NODE["node:fs / node:path / node:url"]
    end

    CLI -->|LocalSourcingManager| SM
    RT -->|"Local / RemoteSourcingManager, fork()"| SM
    SV --> SM & F
    EX & MW & HE -->|import only| MI
    BU & CO -->|LocalFileManager| FM
    HT --> F

    SOURCING --> ER & GL & MT & NODE
```

- **Runtime** (server) — the CLI creates a `LocalSourcingManager` on the build target; `ServerBuilder` hands it to every manager and `fork()`s it for the asset root of a repository.
- **Runtime** (client) — `ClientBuilder` uses a `RemoteSourcingManager`, so file and module access is refused by default.
- **Narrow dependencies** — execution, middleware and health only depend on the `ModuleImporter` interface; `SourcingManager` satisfies it.
- **Build & configuration** — use `FileManager` directly (no module loading needed).
- **File model** — `File` is also the transport object for files served over HTTP (`@jitar/http`, `@jitar/services`).

## Layered structure

```mermaid
flowchart TB
    subgraph Facade["Facade — src/*.ts"]
        SM["SourcingManager<br/>(abstract)"]
        LSM[LocalSourcingManager]
        RSM[RemoteSourcingManager]
    end

    subgraph Files["files/ — file sourcing"]
        FM[FileManager]
        LFM[LocalFileManager]
        RFM[RemoteFileManager]
        FS[[FileSystem]]
        LFS[LocalFileSystem]
        RFS[RemoteFileSystem]
        FILE[(File)]
    end

    subgraph Modules["modules/ — module sourcing"]
        IM[ImportManager]
        LIM[LocalImportManager]
        RIM[RemoteImportManager]
        MR[[ModuleResolver]]
        LMR[LocalModuleResolver]
        RMR[RemoteModuleResolver]
    end

    LSM --> SM
    RSM --> SM
    SM --> FM
    SM --> IM

    LFM --> FM
    RFM --> FM
    FM --> FS
    LFS -.implements.-> FS
    RFS -.implements.-> FS
    FM --> FILE

    LIM --> IM
    RIM --> IM
    IM --> MR
    LMR -.implements.-> MR
    RMR -.implements.-> MR
    LMR -->|getAbsolutePath| FM
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Facade | `src/*.ts` | Combine a file manager and an import manager; multi-pattern `glob`, `fork` to a sub-root |
| Files | `src/files/` | Path resolution & validation, MIME types, read/write; I/O delegated to a `FileSystem` |
| Modules | `src/modules/` | Resolve a specifier to a URL (`ModuleResolver`), then `import()` it |
| Shared | `*/interfaces/`, `*/models/`, `*/types/`, `*/definitions/`, `*/errors/` | Contracts, data holders, constants and one class per error |

- **One-way dependency**: `modules` depends on `files` (the local resolver validates through `FileManager`); `files` never depends on `modules`. The facade depends on both.
- **Barrel exports**: `files/index.ts` and `modules/index.ts` export the package-internal surface; `src/index.ts` exports only what other packages need (see `AGENTS.md` → Exports).
- **Local / Remote pairs**: every layer has a `Local*` and a `Remote*` variant. The base class holds the logic; the variants only wire up their implementation in the constructor.

## Domain model

```mermaid
classDiagram
    class FileReader {
        <<interface>>
        glob(...patterns)
        exists(path)
        read(path) File
    }
    class ModuleImporter {
        <<interface>>
        import(specifier) Module
    }
    class SourcingManager {
        <<abstract>>
        fileManager
        importManager
        fork(path)* SourcingManager
    }
    class FileManager {
        getAbsolutePath(path)
        getRelativePath(path)
        getType(path)
        getContent(path)
        isDirectory(path)
        write(path, content)
        globWithIgnores(pattern, ignores)
        matchesGlob(path, patterns)
    }
    class ImportManager
    class FileSystem {
        <<interface>>
        exists / isDirectory / read / write
        glob(rootPath, pattern)
        matchesGlob(path, pattern)
        join / resolve / relative / isAbsolute
        toPosixPath / mimeType
    }
    class ModuleResolver {
        <<interface>>
        resolve(specifier) url
    }
    class File {
        path
        type
        content: Buffer | string
    }
    class Module {
        <<type>>
        Record~string, unknown~
    }

    FileReader <|.. SourcingManager
    ModuleImporter <|.. SourcingManager
    FileReader <|.. FileManager
    ModuleImporter <|.. ImportManager
    SourcingManager *-- FileManager
    SourcingManager *-- ImportManager
    FileManager o-- FileSystem
    ImportManager o-- ModuleResolver
    FileManager ..> File : creates
    ImportManager ..> Module : returns
```

- **`File`** — immutable data holder (`#private` fields + getters). `content` is a `Buffer` when read locally and may be a `string` when created by a remote/HTTP consumer.
- **`Module`** — plain record of a module's exports.
- **`Files`** — glob pattern constants (`MODULE_PATTERN`, `RESOURCE_PATTERN`, `SEGMENT_PATTERN`) shared with `@jitar/build`.

## Flows

### Reading a file

```mermaid
sequenceDiagram
    participant C as Consumer
    participant SM as SourcingManager
    participant FM as FileManager
    participant FS as FileSystem

    C->>SM: read(path)
    SM->>FM: read(path)
    par type
        FM->>FM: getAbsolutePath(path) → validate
        FM->>FS: mimeType(absolutePath)
        FS-->>FM: type | undefined → default octet-stream
    and content
        FM->>FM: getAbsolutePath(path) → validate
        FM->>FS: exists / isDirectory
        Note over FM: missing or directory → FileNotFound(path)
        FM->>FS: read(absolutePath)
        Note over FM: read error → FileNotRead(path)
    end
    FM-->>C: new File(path, type, content)
```

### Importing a module

```mermaid
sequenceDiagram
    participant C as Consumer
    participant SM as SourcingManager
    participant IM as ImportManager
    participant R as ModuleResolver
    participant FM as FileManager

    C->>SM: import(specifier)
    SM->>IM: import(specifier)
    IM->>R: resolve(specifier)
    alt LocalModuleResolver
        R->>FM: getAbsolutePath('/x' → './x')
        R-->>IM: file:// URL (pathToFileURL)
    else RemoteModuleResolver
        R-->>C: throw ModuleNotLoaded
    end
    IM->>IM: await import(url)
    Note over IM: any failure → ModuleNotLoaded(specifier, cause)
    IM-->>C: Module
```

### Globbing

```mermaid
flowchart LR
    P["SourcingManager.glob(...patterns)"] --> G["FileManager.glob(pattern)<br/>per pattern, in parallel"]
    G --> FS["FileSystem.glob(root, pattern)<br/>cwd = root, files only"]
    FS --> F{inside root?}
    F -- no --> D[drop]
    F -- yes --> U["dedupe (Set)"] --> R["relative POSIX paths"]
```

- `FileManager.glob` returns **absolute** paths; `SourcingManager.glob` returns **relative** paths.
- `globWithIgnores` (used by `@jitar/build`) subtracts the results of the ignore patterns.
- `matchesGlob` (used by `@jitar/build`) tells whether a path fits one of the patterns, also when the file doesn't exist.

## Key patterns

### Facade over two sub-managers

- Consumers see one object (`SourcingManager`) that is both a `FileReader` and a `ModuleImporter`.
- Simple methods delegate 1:1; only `glob` adds logic (multi-pattern, dedupe, relative paths).
- The sub-managers stay reachable through getters for consumers that need more (e.g. `getAbsolutePath`).

### Strategy / adapter for I/O

```mermaid
flowchart LR
    FM["FileManager<br/>(policy: paths, validation, errors)"] --> FS[[FileSystem]]
    FS --> L["LocalFileSystem<br/>node:fs, glob, mime-types"]
    FS --> R["RemoteFileSystem<br/>refuses I/O"]
    FS --> T["TestFileSystem<br/>in-memory (tests)"]

    IM["ImportManager<br/>(policy: error translation)"] --> MR[[ModuleResolver]]
    MR --> LR["LocalModuleResolver<br/>file:// URLs"]
    MR --> RR["RemoteModuleResolver<br/>refuses"]
    MR --> TR["TestModuleResolver<br/>(tests)"]
```

- **Policy vs. mechanism**: the managers own all rules; the adapters are thin wrappers around Node.js/libraries.
- **Injectable**: `FileManager` takes any `FileSystem` (why `FileSystem` is public), enabling POSIX and Windows tests on any platform and in-memory file systems in `@jitar/build` tests.
- **Constructor wiring**: `Local*`/`Remote*` subclasses only choose the adapter, e.g. `LocalFileManager` = `FileManager` + `LocalFileSystem`.

### Root sandbox (single choke point)

```mermaid
flowchart TD
    I[path] --> A{absolute?}
    A -- yes --> RES[resolve]
    A -- no --> J[join root + path] --> RES
    RES --> P[to POSIX]
    P --> V{"relative(root, path)<br/>is '..' / '../…' / absolute?"}
    V -- yes --> X["throw InvalidPath(original path)"]
    V -- no --> OK[absolute path]
```

- `getAbsolutePath()` is the **only** way to a file system path; every path-taking method calls it first.
- Glob results get the same check, but are **dropped** instead of throwing (patterns like `../**/*.js`).
- `fork(path)` validates the sub-path through the same method, so a forked manager is always inside its parent.
- Module specifiers starting with `/` are relative to the **application root**, not the file system root.

### Deny-by-default remote placeholders

- `RemoteFileSystem` and `RemoteModuleResolver` refuse I/O (`RemoteFilesNotSupported`, `ModuleNotLoaded`).
- Only what is needed to *construct* a remote manager works: string-based `join`, `resolve`, `isAbsolute`, `toPosixPath`, and an empty `glob`.
- Gives the client runtime a valid `SourcingManager` without opening a remote loading path.

### Error handling

```mermaid
flowchart LR
    subgraph HTTP-facing["can reach an HTTP caller"]
        FNF["FileNotFound → NotFound (404)"]
        FNR["FileNotRead → ServerError (500)"]
        IP["InvalidPath → Forbidden (403)"]
    end
    subgraph Internal["start-up / unsupported"]
        MNL["ModuleNotLoaded → Error<br/>{ cause }"]
        RFNS["RemoteFilesNotSupported → Error"]
    end
```

- One class per failure, co-located in `*/errors/`.
- Errors that can reach a client extend `@jitar/errors` bases so the transport maps them to the right status code.
- **No sensitive paths**: messages carry the caller's original path or specifier; low-level errors (with absolute paths) are swallowed or kept only as `cause` for logging.

## Design decisions

- **Files only** — globbing uses `nodir: true`, and directories are reported as `FileNotFound`.
- **No copy or delete** — unused, and a recursive delete of a validated path could remove the whole root.
- **POSIX everywhere** — all paths are normalized to forward slashes; `toPosixPath` only swaps separators (no `.`/`..` resolution).
- **Glob root is `cwd`** — glob characters in the root path are never interpreted as a pattern.
- **Synchronous `isDirectory`** — required by `@jitar/build`'s `LocationRewriter` (used in a synchronous `replaceAll` replacer); known limitation.
- **Conservative defaults** — unknown MIME type → `application/octet-stream`; remote access → refused.
- **Escaped module URLs** — `pathToFileURL` escapes `#`, `?`, `%` and spaces in local paths.
