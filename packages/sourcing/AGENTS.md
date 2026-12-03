# @jitar/sourcing

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the sourcing package.

## Purpose

This package provides application sourcing (file and module) functionality for the Jitar runtime. It offers a unified interface for:

- **File sourcing** — Reading, filtering, and managing files from local or remote storage
- **Module sourcing** — Dynamically importing JavaScript/TypeScript modules

The package is organized around a `SourcingManager` facade that coordinates a `FileManager` for file operations and an `ImportManager` for module operations.

## Exports

All public symbols are exported from `src/index.ts` (single entry point, `./dist/index.js`).

| Exported Symbol | Type | Description |
|---|---|---|
| `FileSystem` | interface (type-only) | Defines the low-level file system operations used by `FileManager` (needed to construct a `FileManager` with a test double) |
| `Files` | object | Glob pattern constants (`MODULE_PATTERN`, `RESOURCE_PATTERN`, `SEGMENT_PATTERN`) |
| `File` | class | File model with `location`, `type`, `content`, and `size` |
| `FileManager` | class | Base file manager — path validation, MIME types, reading and writing |
| `LocalFileManager` | class | `FileManager` backed by `LocalFileSystem` |
| `InvalidLocation` | class (error) | Thrown when a path escapes the root location (exported so callers can catch and assert it) |
| `FileNotFound` | class (error) | Thrown when a requested file does not exist |
| `Module` | type (type-only) | Module type alias: `Record<string, unknown>` |
| `ModuleImporter` | interface (type-only) | Defines `import()` for module loading |
| `ModuleNotLoaded` | class (error) | Thrown when a module cannot be loaded (exported so callers can catch and assert it) |
| `SourcingManager` | abstract class | Facade coordinating file and module operations |
| `LocalSourcingManager` | class | `SourcingManager` for the local file system |
| `RemoteSourcingManager` | class | `SourcingManager` for remote locations (placeholder) |

Only what other packages need is exported. `FileSystem`, `InvalidLocation` and `ModuleNotLoaded` are only used by the tests of other packages (`@jitar/build`, `@jitar/execution`), and are deliberately public: a `FileManager` cannot be built with a test double without `FileSystem`, and callers must be able to catch the errors.

Not exported from the package root (internal only): `FileReader`, `RemoteFileManager`, `ImportManager`, `LocalFileSystem`, `RemoteFileSystem`, `FileNotRead`, `RemoteFilesNotSupported`, `LocalImportManager`, `RemoteImportManager`, `LocalModuleLocator`, `RemoteModuleLocator`, `ModuleLocator`. The sub-indexes (`src/files/index.ts`, `src/modules/index.ts`) re-export more than `src/index.ts`, for use inside the package; tests import internal classes by their file path.

## Dependencies

| Package | Usage |
|---|---|
| `glob` (14.0.6) | Glob pattern matching in `LocalFileSystem.filter()` |
| `mime-types` (3.0.2) | MIME type detection in `LocalFileSystem.mimeType()` |
| `@jitar/errors` | Base classes for the errors that can reach a caller (`NotFound`, `Forbidden`, `ServerError`) |
| `@types/mime-types` (dev) | Type definitions for `mime-types` |

Node.js built-ins `node:fs` and `node:path` are used by `LocalFileSystem`.

## Package structure

```
src/
├── index.ts                    ← Main entry point — re-exports all public symbols
├── SourcingManager.ts          ← Abstract base — coordinates file and module operations
├── LocalSourcingManager.ts     ← Concrete implementation for local file system
├── RemoteSourcingManager.ts    ← Concrete implementation for remote (placeholder)
├── files/                      ← File sourcing subsystem
│   ├── index.ts                ← Re-exports file-related symbols
│   ├── FileManager.ts          ← Base file manager — path validation, MIME types, read/write
│   ├── LocalFileManager.ts     ← Local file system implementation
│   ├── LocalFileSystem.ts      ← Node.js file system adapter (fs, glob, mime-types)
│   ├── RemoteFileManager.ts    ← Remote file system (placeholder)
│   ├── RemoteFileSystem.ts     ← Remote file system stub (most operations throw)
│   ├── definitions/
│   │   └── Files.ts            ← Pattern constants (MODULE, RESOURCE, SEGMENT)
│   ├── errors/
│   │   ├── FileNotFound.ts     ← Thrown when a file cannot be found
│   │   ├── FileNotRead.ts      ← Thrown when an existing file cannot be read
│   │   ├── InvalidLocation.ts  ← Thrown when path escapes the root
│   │   └── RemoteFilesNotSupported.ts  ← Thrown by remote operations
│   ├── interfaces/
│   │   ├── FileReader.ts       ← Interface for file read operations
│   │   └── FileSystem.ts       ← Interface for file system operations
│   └── models/
│       └── File.ts             ← File model with location, type, content, size
└── modules/                    ← Module sourcing subsystem
    ├── index.ts                ← Re-exports module-related symbols
    ├── ImportManager.ts        ← Base module importer — dynamic import wrapper
    ├── LocalImportManager.ts   ← Local module import implementation
    ├── LocalModuleLocator.ts   ← Local module path resolution (file:// URLs)
    ├── RemoteImportManager.ts  ← Remote module import (placeholder — throws)
    ├── RemoteModuleLocator.ts  ← Remote module path resolution (placeholder — throws)
    ├── errors/
    │   └── ModuleNotLoaded.ts  ← Thrown when a module cannot be loaded
    ├── interfaces/
    │   ├── ModuleImporter.ts   ← Interface for module import operations
    │   └── ModuleLocator.ts    ← Interface for module path resolution
    └── types/
        └── Module.ts           ← Module type alias: Record<string, unknown>
```

## Architecture

### Overview

#### Three-Layer Architecture

1. **SourcingManager (Facade)** — Abstract base class that coordinates file and module operations. Implements both `FileReader` and `ModuleImporter` interfaces. Provides `filter()`, `exists()`, `read()`, and `import()` methods, exposes `fileManager` and `importManager` getters, and declares an abstract `fork(location)` that creates a new sourcing manager rooted at a (validated) sub-location. `filter()` accepts multiple patterns and returns locations relative to the root, each location once, even when it matches more than one pattern.

2. **FileManager (Sub-manager)** — Handles all file system operations including path resolution, MIME type detection, content reading and writing (`read`, `write`, `exists`, `isDirectory`, `filter`, `filterWithIgnores`, `normalizeLocation`, `getAbsoluteLocation`, `getRelativeLocation`, `getType`, `getContent`). Validates all paths to prevent directory traversal attacks. Delegates the actual I/O to a `FileSystem` implementation.

3. **ImportManager (Sub-manager)** — Handles module loading via dynamic `import()`. Delegates path resolution to a `ModuleLocator`.

#### File and Module Sourcing

| Class | Responsibility |
|---|---|
| `SourcingManager` | Abstract facade — coordinates file and module operations, provides `filter()`, `exists()`, `read()`, `import()`, `fork()` |
| `LocalSourcingManager` | Combines `LocalFileManager` + `LocalImportManager` |
| `RemoteSourcingManager` | Combines `RemoteFileManager` + `RemoteImportManager` |
| `FileManager` | Base file manager — path validation, MIME types, content reading and writing |
| `LocalFileManager` | Local file system implementation using Node.js `fs` and `glob` |
| `LocalFileSystem` | Node.js file system adapter wrapping `fs`, `path`, `glob`, and `mime-types` |
| `RemoteFileManager` | Remote file system using `RemoteFileSystem` (I/O operations throw `RemoteFilesNotSupported`) |
| `RemoteFileSystem` | Remote file system stub (I/O operations throw `RemoteFilesNotSupported`) |
| `File` | Model class with `location`, `type`, `content`, and `size` properties |
| `ImportManager` | Base module importer — wraps dynamic `import()` with error translation |
| `LocalImportManager` | Local module import using `LocalModuleLocator` |
| `LocalModuleLocator` | Resolves filenames to `file://` URLs for local modules |
| `RemoteImportManager` | Remote module import (placeholder — throws `ModuleNotLoaded`) |
| `RemoteModuleLocator` | Remote module path resolution (placeholder — throws `ModuleNotLoaded`) |

#### Interfaces

| Interface | Purpose |
|---|---|
| `FileReader` | Defines `filter()`, `exists()`, and `read()` for file reading |
| `FileSystem` | Defines file system operations: `exists`, `filter`, `isAbsolute`, `isDirectory`, `join`, `read`, `resolve`, `relative`, `normalize`, `mimeType`, `write` |
| `ModuleImporter` | Defines `import()` for module loading |
| `ModuleLocator` | Defines `locate()` for module path resolution |

### Decisions

- **Facade over two sub-managers**: Consumers interact with `SourcingManager`; file and module concerns are separated into `FileManager` and `ImportManager`.
- **Pluggable file system**: `FileManager` holds no I/O logic itself; local vs. remote behavior is injected via a `FileSystem` implementation.
- **Validated paths only**: Every file system access with a filename goes through `FileManager.getAbsoluteLocation()`, so paths are always validated. `filter()` and `filterWithIgnores()` take a pattern instead of a filename, and drop every result outside the root (see Path Validation and Security).
- **No sensitive paths in errors**: `FileNotFound`, `FileNotRead`, `InvalidLocation` and `ModuleNotLoaded` receive the original filename, never the resolved absolute location. `FileManager.getContent()` throws `FileNotFound(filename)` for a missing file or a directory, and translates a read error of the file system (which contains the absolute location) into `FileNotRead(filename)`. `ImportManager.import()` throws `ModuleNotLoaded(filename, cause)`; the cause (the error of the import, which may contain the absolute location) is kept for logging only.
- **No copy or delete**: The package reads, filters and writes files, but does not copy or delete them. Nothing used these operations, and a recursive delete of a validated location could remove the whole root (`delete('')`).
- **Remote is a deliberate placeholder**: Remote file/module loading is not supported for security reasons (see Remote File System Placeholder).

## Coding Conventions

### File Organization

- **1 file per logical component** (class, interface, or type).
- Each subsystem (`files/`, `modules/`) has its own sub-folders: shared types under `types/`, interfaces under `interfaces/`, error classes under `errors/`, definition constants under `definitions/`, models under `models/`.
- Index files re-export all public members via `export { default as <Name> }` pattern.

### Exports

- **Classes**: `export default` (e.g., `export default class FileManager`).
- **Index files**: Re-export using `export { default as <Name> }` pattern (`export type { ... }` for interfaces and types).
- **Types**: Exported via `export default` when shared (e.g., `Module`).
- **Error classes**: `export default` for named error classes.

### Private Fields

- Use JavaScript private syntax (`#`) for all private properties and methods.
- Private fields are declared at the top of the class body.
- Private methods use `#camelCase` naming (e.g., `#validateLocation`).

### Naming

- Class names: `PascalCase` (e.g., `FileManager`, `SourcingManager`, `LocalFileSystem`).
- Private fields: `#camelCase` (e.g., `#rootLocation`, `#fileSystem`).
- Private methods: `#camelCase` (e.g., `#validateLocation`).
- Interface names: `PascalCase` without `I` prefix (e.g., `FileReader`, `FileSystem`).

### Path Normalization

- Windows backslashes are normalized to POSIX forward slashes via `normalize()`.

## Path Validation and Security

`FileManager.getAbsoluteLocation()` validates all paths to prevent directory traversal attacks:

1. Resolves the path to an absolute location
2. Normalizes the path (converts Windows backslashes to POSIX forward slashes)
3. Checks that the normalized relative path does not escape the root (`..` or starting with `../`)
4. Checks that the path does not reference a different root (e.g., different drive letter on Windows)

If validation fails, `InvalidLocation` is thrown with the original filename (not the absolute path) to avoid exposing sensitive filesystem information.

`FileManager.filter()` (and so `filterWithIgnores()`) uses the same checks 3 and 4 on every result of the file system. A pattern can point outside the root (for example `../**/*.js`), so results outside the root are dropped instead of throwing.

## Error Classes

| Error Class | Base | When Thrown |
|---|---|---|
| `FileNotFound(filename)` | `NotFound` | A requested file does not exist, or is a directory |
| `FileNotRead(filename)` | `ServerError` | A requested file exists, but cannot be read (for example no permission) |
| `InvalidLocation(filename)` | `Forbidden` | A path escapes the root location (directory traversal or different drive) |
| `RemoteFilesNotSupported()` | `Error` | A remote file system I/O operation is attempted |
| `ModuleNotLoaded(filename, cause)` | `Error` | A module cannot be loaded (wraps the underlying error via `cause`) |

`FileNotFound`, `FileNotRead` and `InvalidLocation` can reach the caller of an HTTP request (for example through `LocalRepository` in `@jitar/services`), so they extend the `@jitar/errors` base that gives the right status code (404, 500 and 403). The other errors only happen during start-up or for unsupported remote operations, and extend `Error`.

## Testing Conventions

### Test Structure

- Tests live in `test/`, which mirrors `src/` (`test/files/`, `test/files/errors/`, `test/files/models/`, `test/modules/`). Each folder with specs has its own `fixtures/` folder.
- Test files are named `<ComponentName>.spec.ts`, and follow the `write-test` skill.
- Coverage is limited to `src/**/*.ts` (`vitest.config.ts`).

### Current Test Coverage

| Spec | Tests |
|---|---|
| `SourcingManager.spec.ts` | Getters and `filter` (single, multiple, overlapping, no patterns); one wiring test each for the delegating `exists`, `read` and `import` |
| `LocalSourcingManager.spec.ts` | `fork` into a sub-location of the real application fixture, and outside the root |
| `RemoteSourcingManager.spec.ts` | `fork` is refused with `RemoteFilesNotSupported` |
| `files/FileManager.spec.ts` | Every public member, POSIX and Windows, including `InvalidLocation` / `FileNotFound` cases and patterns that point outside the root |
| `files/LocalFileSystem.spec.ts` | Only the methods with logic of their own: `exists`, `isDirectory`, `filter` (files only, glob characters in the location), `normalize`, `mimeType` |
| `files/RemoteFileSystem.spec.ts` | Every method: refused I/O and the string-based path helpers |
| `files/errors/FileNotFound.spec.ts` | Base class (`NotFound`) and message |
| `files/errors/FileNotRead.spec.ts` | Base class (`ServerError`) and message |
| `files/errors/InvalidLocation.spec.ts` | Base class (`Forbidden`) and message |
| `files/models/File.spec.ts` | Getters and `size` for buffer and string content |
| `modules/ImportManager.spec.ts` | Importing real fixture modules, and `ModuleNotLoaded` (with the given filename and the cause) for faulty and missing modules |
| `modules/LocalModuleLocator.spec.ts` | Relative and `/`-prefixed specifiers, escaping of URL characters, and specifiers outside the root |
| `modules/RemoteModuleLocator.spec.ts` | `locate` is refused with `ModuleNotLoaded` |

The I/O methods of `LocalFileSystem` (`read`, `write`) are direct calls to Node.js, and are not tested. Known gaps are marked with `TODO` comments that refer to `REVIEW_RESULTS.md`.

Each behavior is tested once, in the spec of the class that implements it. A method that only delegates gets a single test to check the wiring. The exception is the "outside the root" case, which is tested on every `FileManager` method that accesses the file system, to make sure each of them validates its paths.

### Test Doubles

- **TestFileSystem** (`test/files/fixtures/`): In-memory `FileSystem` with configurable files, directories, unreadable files, filter results and MIME types. Reading an unreadable file rejects with an error that contains the absolute location, like Node.js does. It works the same on every machine, so POSIX and Windows paths can be tested on any platform. Call `reset()` in a `beforeEach` when a test writes.
- **TestModuleLocator** (`test/modules/fixtures/`): Resolves filenames against a base URL without validation.
- **TestSourcingManager** (`test/fixtures/`): Concrete `SourcingManager` with injected sub-managers; `fork` returns itself.

### Test Fixtures

| Fixture File | Description |
|---|---|
| `test/fixtures/application/` | Real application folder with `module.js`, `faulty.js` (throws when loaded), `data.txt` and `nested/nested.js` |
| `test/fixtures/locations.fixture.ts` | `LOCATIONS`: the application folder (path and URL) and a remote location |
| `test/fixtures/filenames.fixture.ts` | `FILENAMES`: inputs and outputs for the sourcing manager specs |
| `test/fixtures/sourcingManagers.fixture.ts` | `SOURCING_MANAGERS` (`TEST`, `LOCAL`, `REMOTE`), plus the `fileManager` and `importManager` of `TEST` |
| `test/files/fixtures/fileSystems.fixture.ts` | `FILE_SYSTEMS`: POSIX and Windows `TestFileSystem` instances |
| `test/files/fixtures/fileManagers.fixture.ts` | `FILE_MANAGERS`: POSIX and Windows `FileManager` instances |
| `test/files/fixtures/paths.fixture.ts` | `PATHS`: POSIX, Windows, local and remote inputs and expected outputs |
| `test/files/fixtures/glob[ch]{ars}/` | Real folder with glob characters in its name, for `LocalFileSystem.filter()` |
| `test/files/errors/fixtures/errors.fixture.ts` | `ERRORS`: `FileNotFound`, `FileNotRead` and `InvalidLocation` instances and their expected messages |
| `test/files/models/fixtures/files.fixture.ts` | `FILES`: `File` instances with buffer and string content |
| `test/modules/fixtures/moduleLocators.fixture.ts` | `MODULE_LOCATORS`: `LOCAL`, `REMOTE` and `TEST` locators |
| `test/modules/fixtures/importManagers.fixture.ts` | `IMPORT_MANAGERS`: `ImportManager` with the `TestModuleLocator` |
| `test/modules/fixtures/modules.fixture.ts` | `MODULES`: module inputs and expected URLs, names and errors |

Fixture modules in another test folder are imported directly (for example `../../fixtures/locations.fixture`), not through its `index.ts`, to avoid circular imports.

## Configuration

- Extends root `tsconfig.json` with `rootDir: ./src` and `outDir: ./dist`.
- Package is `private: true` — it is not published independently.
- TypeScript target: `esnext`, module: `esnext`, moduleResolution: `bundler`.
- Test coverage uses the `v8` provider via `vitest.config.ts`.

## Key Implementation Details

### Default MIME Type

When `mime-types.lookup()` returns `false` (unknown file type), `LocalFileSystem.mimeType()` returns `undefined` and `FileManager.getType()` falls back to `'application/octet-stream'` as the default MIME type.

### Glob Pattern Constants

The `Files` definition object provides reusable glob patterns:

```typescript
const Files =
{
    MODULE_PATTERN: '**/*.js',
    RESOURCE_PATTERN: '**/*.json',
    SEGMENT_PATTERN: '**/*.json'
} as const;

type FilePattern = typeof Files[keyof typeof Files];
```

`Files.ts` also exports the derived `FilePattern` type. It is not exported from the package root, because no other package needs it.

### Remote File System Placeholder

`RemoteFileSystem` and `RemoteModuleLocator` are intentionally stub implementations. Their operations throw `RemoteFilesNotSupported()` or `ModuleNotLoaded()` because remote file/module loading is not yet supported due to security considerations. Exceptions in `RemoteFileSystem`: `filter()` returns an empty list, and the pure path helpers (`isAbsolute`, `join`, `resolve`, `normalize`) are implemented with simple string logic so a `RemoteFileManager` can be constructed. If remote support is ever needed, a multi-protocol interface would be required.

### Local Module Resolution

`LocalModuleLocator.locate()` converts filenames to `file://` URLs:

- Absolute paths (starting with `/`) are resolved relative to the file manager's root (prefixed with `.`).
- Other paths are resolved via `getAbsoluteLocation()` against the root as-is.
- The result is a `file://` URL suitable for dynamic `import()`, built with `pathToFileURL` so characters with a meaning in a URL (`#`, `?`, `%`, spaces) are escaped.

Vitest's module loader does not decode escaped `file://` URLs, so importing a module from a location with these characters only works in plain Node.js, and is not tested end-to-end. `LocalModuleLocator.spec.ts` tests the escaping itself.

### Files only

The package sources files, not directories. `LocalFileSystem.filter()` passes `nodir: true` to `glob`, so patterns like `assets/**/*` only match files, and `FileManager.getContent()` throws `FileNotFound(filename)` for a directory, the same as for a missing file.

### Glob root

`LocalFileSystem.filter()` passes the root location to `glob` as `cwd`, and only the pattern is matched. Glob characters in the root location (`[`, `]`, `{`, `}`, `*`, `?`, ...) are therefore never interpreted as a pattern.

### Synchronous `isDirectory`

`LocalFileSystem.isDirectory()` is synchronous because it is used by the build package's `LocationRewriter` inside a `replaceAll` replacer, which only accepts synchronous functions. It returns `false` for non-existing locations instead of throwing.

## Workflow

When working with this package:

1. **Read the source**: Understand whether you need file sourcing (`FileManager`) or module sourcing (`ImportManager`).
2. **Follow naming conventions**: Class names `PascalCase`, `#` for private, `camelCase` for methods.
3. **Use workspace aliases**: Import from `@jitar/...` for cross-package dependencies, never relative paths across `packages/`.
4. **Export through index files**: Every public class must be re-exported via `src/index.ts` and the appropriate sub-index file.
5. **Write tests**: Create tests that verify path validation, error handling, and both success and failure paths.
6. **Run `npm run lint`** after making changes.
7. **Run `npm run test`** to verify all tests pass.

## Commands

| Command | Script | Description |
|---|---|---|
| `npm run test` | `vitest run` | Run tests |
| `npm run test-coverage` | `vitest run --coverage` | Run tests with coverage |
| `npm run lint` | `eslint` | Lint source files |
| `npm run build` | `tsc -p tsconfig.json` | Compile to `./dist` |
| `npm run clean` | `shx rm -rf dist` | Remove build artifacts |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
