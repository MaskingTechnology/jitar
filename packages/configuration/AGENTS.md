# @jitar/configuration

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the configuration package.

## Purpose

This package provides configuration loading, parsing, and validation for the Jitar runtime. It reads JSON configuration files, replaces environment variables with their values, validates configurations against schemas, and exposes configuration types for runtime and service layers.

It is a **private** package within the Jitar monorepo and is not published independently.

## Exports

The package exports the following at its entry point (`dist/index.js`):

| Exported Symbol | Type | Description |
| --- | --- | --- |
| `LocalConfigurationManager` | class | `ConfigurationManager` that reads from the local file system (`LocalFileManager` for a root path) |
| `RuntimeConfiguration` | type | Build-time configuration (source, target, segments, resources, build) |
| `ServiceConfiguration` | type | Runtime service configuration (url, setUp, tearDown, middleware, healthChecks, http, gateway, proxy, repository, standalone, worker, remoteWorker) |
| `StandaloneConfiguration` | type | Standalone service sub-type definition |
| `ProxyConfiguration` | type | Proxy service sub-type definition |
| `WorkerConfiguration` | type | Worker service sub-type definition |
| `GatewayConfiguration` | type | Gateway service sub-type definition |
| `RepositoryConfiguration` | type | Repository service sub-type definition |

`HttpConfiguration` and `RemoteWorkerConfiguration` are part of `ServiceConfiguration` (and exported from `service/index.ts`) but are not re-exported from the package entry point, because no other package imports them; they are reached through `ServiceConfiguration.http` and `ServiceConfiguration.remoteWorker`. Only export a sub-type from the entry point when another package needs it.

`ConfigurationManager` itself is not exported from the entry point. It is the base class that takes any `FileManager`; `LocalConfigurationManager` extends it with `constructor(rootPath: string = './')` and only creates the `LocalFileManager`.

The `ConfigurationManager` (and so `LocalConfigurationManager`) exposes three methods:

- `configureEnvironment(filename?: string)` — loads the given environment file; a file that does not exist throws `EnvironmentFileNotFound`, and a file that cannot be loaded throws `EnvironmentFileNotLoaded`. There is no default file: without a filename nothing is loaded, so callers pass their optional setting (`--env-file` in the CLI, `environmentFile` in the Vite plugin) straight through.
- `getRuntimeConfiguration(filename?: string)` — builds runtime configuration. Without a filename it reads `'./jitar.json'` and applies all defaults when that file is missing; a given file that does not exist throws `ConfigurationFileNotFound`.
- `getServiceConfiguration(filename: string)` — builds service configuration; a file that does not exist throws `ConfigurationFileNotFound`.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/sourcing` | `FileManager` (base class, used by `ConfigurationManager`) and `LocalFileManager` (used by `LocalConfigurationManager`) for file operations |
| `@jitar/validation` | `Validator` class and `ValidationScheme` / `ValidationResult` types for configuration validation |
| `dotenv` | `.env` file loading |

All intra-monorepo dependencies use workspace aliases (`@jitar/...`). Never use relative paths across `packages/`.

## Package structure

The package is organized into four logical modules:

```
src/
├── index.ts                          ← Main exports (types + LocalConfigurationManager)
├── ConfigurationManager.ts           ← Orchestrator — composes all sub-components around a FileManager
├── LocalConfigurationManager.ts      ← ConfigurationManager with a LocalFileManager for a root path
├── environment/                      ← .env file handling
│   ├── Configurator.ts               ← EnvironmentConfigurator (dotenv)
│   └── errors/                       ← EnvironmentFileNotFound, EnvironmentFileNotLoaded
├── runtime/                          ← Runtime configuration (source, target, segments, resources, build)
│   ├── ConfigurationBuilder.ts       ← RuntimeConfigurationBuilder
│   ├── definitions/                  ← RuntimeConfiguration type, DefaultValues, validationScheme
│   └── errors/                       ← RuntimeConfigurationInvalid
├── service/                          ← Service configuration (url, http, gateway, proxy, repository, standalone, worker, remoteWorker)
│   ├── ConfigurationBuilder.ts       ← ServiceConfigurationBuilder
│   ├── definitions/                  ← ServiceConfiguration + sub-type definitions and validation schemes
│   └── errors/                       ← ServiceConfigurationInvalid
└── utils/                            ← Shared utility: JSON reading with env var interpolation
    ├── ConfigurationReader.ts        ← Reads JSON, replaces ${VAR} patterns
    └── errors/                       ← ConfigurationFileNotFound, EnvironmentVariableNotSet, InvalidConfigurationContent, InvalidConfigurationFile
```

## Architecture

### Overview

#### Component Responsibilities

| Component | Responsibility |
|---|---|
| `ConfigurationManager` | Facade — composes `EnvironmentConfigurator`, `RuntimeConfigurationBuilder`, and `ServiceConfigurationBuilder` around an injected `FileManager` |
| `LocalConfigurationManager` | Public entry point — creates a `LocalFileManager` for the root path and passes it to `ConfigurationManager` |
| `EnvironmentConfigurator` | Does nothing without a filename; otherwise checks that the given environment file exists (through the file manager), throws `EnvironmentFileNotFound` when it doesn't, and loads it via `dotenv`; throws `EnvironmentFileNotLoaded` when `dotenv` returns an error |
| `ConfigurationReader` | Reads JSON files, replaces `${VAR}` patterns with `process.env` values, throws `InvalidConfigurationFile` for non-JSON, `InvalidConfigurationContent` for malformed JSON and `EnvironmentVariableNotSet` for missing variables |
| `RuntimeConfigurationBuilder` | Builds `RuntimeConfiguration` with defaults, adds `meta` (root, configFile); requires a given file to exist |
| `ServiceConfigurationBuilder` | Builds `ServiceConfiguration`, adds `meta`; always requires the file to exist. All service types (`gateway`, `worker`, etc.) are optional here; that exactly one is set is checked by the `ServerBuilder` in `@jitar/runtime` (`NoServiceConfigured`, `MultipleServicesConfigured`) |
| `RuntimeConfiguration` | Type + validation scheme for build-time configuration |
| `ServiceConfiguration` | Type + validation scheme for runtime service configuration (aggregates all sub-types) |

#### Key Data Flow

1. `LocalConfigurationManager` is instantiated with an optional `rootPath` (defaults to `'./'`), creates a `LocalFileManager` for it, and passes that to the `ConfigurationManager` constructor.
2. `ConfigurationManager` creates an `EnvironmentConfigurator` with the file manager, and a shared `ConfigurationReader` (around the file manager) and `Validator` for the `RuntimeConfigurationBuilder` and `ServiceConfigurationBuilder`.
3. `configureEnvironment()` checks that the environment file exists and loads it (via `dotenv`), resolving the path through the file manager.
4. `getRuntimeConfiguration()` / `getServiceConfiguration()` delegate to their respective builders.
5. Each builder uses a `ConfigurationReader` (which reads JSON, interpolates env vars) and a `Validator` (from `@jitar/validation`).
6. Validation failures throw package-specific error classes (`RuntimeConfigurationInvalid`, `ServiceConfigurationInvalid`).

#### Validation Schemes

Each configuration type exports a `validationScheme` (of type `ValidationScheme` from `@jitar/validation`). Supported scheme types include: `string`, `url`, `integer`, `boolean`, `list` (with optional `items`), and `group` (with nested `fields`). All fields are optional unless explicitly marked `required: true`.

### Decisions

- **Private package**: This package is not published. It is consumed only by other packages within the monorepo.
- **File manager injection**: `ConfigurationManager` depends on the `FileManager` base class, not on `LocalFileManager`, so other variants (for example a future `RemoteConfigurationManager`) can provide their own file manager. Each variant is a `*ConfigurationManager` subclass that only creates its file manager. Note that `EnvironmentConfigurator` hands the resolved path to `dotenv`, which always reads from the local file system.
- **Environment variable interpolation**: `${VAR}` patterns are replaced in the raw JSON text, with the value escaped for use inside a JSON string. A variable that is not set throws `EnvironmentVariableNotSet` instead of resolving to a placeholder, because a placeholder would turn a missing secret (like a `trustKey`) into a known value.
- **Known interpolation limits, accepted for now**: The pattern `/\${([^}]*)}/g` is deliberately kept simple. Changing any of these limits is a decision about the configuration format, so don't fix them without explicit instruction:
  - Any text between `${` and `}` is taken as the variable name, so `${}` or `${ HOST }` are looked up as-is. The error shows the complete placeholder (for example `'${}'`), so such mistakes are still recognizable.
  - There is no escape syntax: a literal `${...}` cannot be written in a configuration value.
  - Replacement works on the raw JSON text, so placeholders in keys are replaced too. This is also what allows a variable to stand for a non-string value (for example `"port": ${PORT}`); replacing only inside parsed string values would lose that.
- **No default environment file**: Like Node.js, the package never loads a `.env` file on its own. An environment file is only loaded when one is given, and a given file must exist; otherwise a typo in the path would silently start the application without its environment. Deciding what happens without a file is this package's responsibility, so callers don't check for `undefined` themselves.
- **The builders decide what a missing file means**: `ConfigurationReader.read()` does not check existence (reading a missing file fails in the file manager); each builder checks once with `ConfigurationReader.exists()` before reading. Only the runtime builder treats a missing default `./jitar.json` as empty content, so all defaults apply.
- **A given configuration file must exist**: Like the environment file, a configuration file that was given explicitly must exist, otherwise a typo in the path would silently fall back to defaults or report missing fields. The builders throw `ConfigurationFileNotFound` for it: the service builder always (a service has no defaults), the runtime builder only when a filename was given.
- **ConfigurationReader throws `InvalidConfigurationFile` for non-JSON files**: Only `.json` files are accepted.

## Coding Conventions

Follow the monorepo-wide conventions documented in the root [`CODING_STANDARDS.md`](../../CODING_STANDARDS.md) and the root [`AGENTS.md`](../../AGENTS.md).

Package-specific conventions:

- **1 file per logical component** (class, type, or error).
- **Group related types and their validation schemes** in the same file (e.g., `RuntimeConfiguration.ts` contains the type definition, `DefaultValues`, and `validationScheme`).
- **Classes and default types**: `export default` (e.g., `export default class ConfigurationBuilder`).
- **Named exports for shared values**: `const DefaultValues`, `validationScheme` are exported via `export { ... }`.
- **Index files**: Re-export from sub-modules using `export { default as <Name> }` pattern.
- **Private fields**: Use JavaScript private syntax (`#fieldName`).
- **Import ordering**: External dependencies first, then core (workspace) dependencies, then runtime dependencies, then types.
- **Imports within the package**: Use relative paths. Imports across packages: use workspace aliases (`@jitar/...`).
- **Every sub-module** (`runtime/`, `service/`, `utils/`, `environment/`) must have an `index.ts` that re-exports all public members.
- **Do not export types/functions** unless they need to be shared across components.
- **Never use `null`** — use `undefined` unless an external library requires it.
- **Do not disable ESLint rules** with inline comments without explicit approval.
- **Always run `npm run lint`** after modifying TypeScript files.
- **Always run `npm run test`** to verify all tests pass before considering changes complete.

## Error Classes

- `RuntimeConfigurationInvalid` — thrown when runtime configuration fails validation. Message format: `Invalid runtime configuration '<filename>'\n => <error messages joined by '\n => '>` (the same layout as `ServiceConfigurationInvalid`).
- `ServiceConfigurationInvalid` — thrown when service configuration fails validation. Message format: `Invalid service configuration '<filename>'\n => <error messages joined by '\n => '>`.
- `ConfigurationFileNotFound` — thrown when the service configuration file, or a runtime configuration file that was given explicitly, does not exist. Message format: `Configuration file '<filename>' not found`.
- `EnvironmentFileNotFound` — thrown when the given environment file does not exist. Message format: `Environment file '<filename>' not found`.
- `EnvironmentFileNotLoaded` — thrown when the given environment file exists but `dotenv` cannot load it (for example, no read permission); the `dotenv` error is passed as `cause`. `dotenv` returns this error instead of throwing (and doesn't print it), so the configurator checks the result. Message format: `Environment file '<filename>' could not be loaded`.
- `EnvironmentVariableNotSet` — thrown when a configuration file uses a `${VAR}` pattern for a variable that is not set. The complete placeholder is shown, including `${` and `}`. Message format: `Environment variable for '<placeholder>' in '<filename>' is not set`.
- `InvalidConfigurationContent` — thrown when a JSON configuration file cannot be parsed; the `SyntaxError` is passed as `cause`. Message format: `Configuration file '<filename>' does not contain valid JSON`.
- `InvalidConfigurationFile` — thrown when a configuration file exists but is not JSON (checked via `file.type.includes('json')`). Message format: `Configuration file '<filename>' is not a JSON file`.

## Testing

- **Framework**: `vitest` (configured via `vitest.config.ts`).
- **Coverage**: `v8` provider.
- **Commands**: `npm run test` (run tests), `npm run test-coverage` (run with coverage).
- **Test files**: Named `<ComponentName>.spec.ts`, placed in `test/<module>/`, mirroring `src/`.
- **Fixtures**: Organized in `test/<module>/fixtures/` mirroring source structure.
- **Patterns**:
  - Use `vi.stubEnv()` for environment variable tests, and call `vi.unstubAllEnvs()` in an `afterEach` (not at the end of the test), so a failing assertion can't leak stubbed variables into other tests.
  - Use `await expect(promise).resolves.toEqual(...)` for success cases.
  - Use `await expect(promise).rejects.toEqual(new <ErrorClass>(...))` for error cases.
  - Use the real `FileManager` from `@jitar/sourcing` with the shared in-memory `TestFileSystem` (`test/fixtures/TestFileSystem.ts`), rooted at `PATHS.ROOT` (`test/fixtures/paths.fixture.ts`). The file system takes `File` fixtures, and their type is returned as the mime type. This is the same pattern as the build and sourcing packages, so path handling and missing-file errors are the real ones. Tests never use real files: for `EnvironmentConfigurator` only the failure cases are tested (dotenv reads an existing file from the file system directly; the not-loaded case uses a file that exists in the `TestFileSystem` but not on disk), and `LocalConfigurationManager` is not tested (only creates a `LocalFileManager`).

## Build and Validation

TypeScript extends the root `tsconfig.json` with `rootDir: ./src` and `outDir: ./dist`. Test files and `vite.config.ts` are excluded from compilation.

## Commands

| Command | Description |
| --- | --- |
| `npm run build` | Compile TypeScript (`tsc -p tsconfig.json`) |
| `npm run clean` | Remove `dist/` directory (`shx rm -rf dist`) |
| `npm run lint` | Run ESLint (configured at monorepo root) |
| `npm run test` | Run all tests via `vitest` |
| `npm run test-coverage` | Run tests with coverage report (`vitest run --coverage`) |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
