# @jitar/configuration

Extends the root [`AGENTS.md`](../../AGENTS.md). Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing a manager, builder, reader or definition: it holds the consumers, layered structure, configuration model, pipelines and design decisions.

## Purpose

Loads an optional environment file, reads JSON configuration files with `${VAR}` interpolation, validates them, and provides the `RuntimeConfiguration` and `ServiceConfiguration` types. Private package: only consumed inside the monorepo.

## Public surface

`src/index.ts` exports `LocalConfigurationManager` and the types `RuntimeConfiguration`, `ServiceConfiguration`, `StandaloneConfiguration`, `ProxyConfiguration`, `WorkerConfiguration`, `GatewayConfiguration` and `RepositoryConfiguration`. Everything else stays internal:

- `ConfigurationManager` is the base class that takes any `FileManager`; a `*ConfigurationManager` subclass only creates its file manager.
- `HttpConfiguration` and `RemoteWorkerConfiguration` are reached through `ServiceConfiguration.http` / `.remoteWorker`. Export a sub-type from the entry point only when another package imports it.

`ConfigurationManager` methods:

- `configureEnvironment(filename?)` loads nothing without a filename; callers pass their optional setting (`--env-file` in the CLI, `environmentFile` in the Vite plugin) straight through.
- `getRuntimeConfiguration(filename?)` reads `./jitar.json` by default and applies all defaults when that default file is missing.
- `getServiceConfiguration(filename)` always requires the file. All service types are optional here; `ServerBuilder` in `@jitar/runtime` checks that exactly one is set.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/sourcing` | `FileManager` (injected into `ConfigurationManager`), `LocalFileManager` (created by `LocalConfigurationManager`) |
| `@jitar/validation` | `Validator`, `ValidationScheme` and `ValidationResult` for validating configurations |
| `dotenv` | Loading the environment file |

## Constraints

- **Fail loudly on anything given**: a given environment or configuration file must exist (`EnvironmentFileNotFound`, `ConfigurationFileNotFound`), and every used `${VAR}` must be set (`EnvironmentVariableNotSet`), so a typo or a missing secret like `trustKey` never falls back silently.
- **Builders own the missing-file decision**: each builder checks `ConfigurationReader.exists()` once before `read()`; the reader itself stays a plain read/interpolate/parse utility.
- **Interpolation limits are a format decision**: the pattern `/\${([^}]*)}/g` works on the raw JSON text (values JSON-escaped), which is what allows `"port": ${PORT}`. Keep these limits as they are unless explicitly instructed:
  - any text between `${` and `}` is the name, so `${}` and `${ HOST }` are looked up as-is (the error shows the full placeholder);
  - there is no escape syntax for a literal `${...}`;
  - placeholders in keys are replaced too.
- **`dotenv` reads locally**: `EnvironmentConfigurator` checks existence through the `FileManager`, but `dotenv` reads the resolved path from the local file system. `dotenv` returns its error instead of throwing, so the configurator checks the result.
- **Definition files**: one `definitions/<X>Configuration.ts` holds the type (`export default`), its `validationScheme` and, for runtime, `DefaultValues` (named exports), so a field is added in one place.
- **Feature prefixes**: sub-module `index.ts` files rename on re-export (`Configurator` → `EnvironmentConfigurator`, `ConfigurationBuilder` → `RuntimeConfigurationBuilder` / `ServiceConfigurationBuilder`).

## Error messages

| Error | Thrown when | Message |
| --- | --- | --- |
| `RuntimeConfigurationInvalid` | runtime validation fails | `Invalid runtime configuration '<filename>'\n => <errors joined by '\n => '>` |
| `ServiceConfigurationInvalid` | service validation fails | `Invalid service configuration '<filename>'\n => <errors joined by '\n => '>` |
| `ConfigurationFileNotFound` | service file, or a given runtime file, is missing | `Configuration file '<filename>' not found` |
| `EnvironmentFileNotFound` | given environment file is missing | `Environment file '<filename>' not found` |
| `EnvironmentFileNotLoaded` | `dotenv` cannot load an existing file (`cause` = `dotenv` error) | `Environment file '<filename>' could not be loaded` |
| `EnvironmentVariableNotSet` | a `${VAR}` is not set (full placeholder shown) | `Environment variable for '<placeholder>' in '<filename>' is not set` |
| `InvalidConfigurationContent` | JSON cannot be parsed (`cause` = `SyntaxError`) | `Configuration file '<filename>' does not contain valid JSON` |
| `InvalidConfigurationFile` | file type does not include `json` | `Configuration file '<filename>' is not a JSON file` |

## Testing

- Use the real `FileManager` from `@jitar/sourcing` on the in-memory `TestFileSystem` (`test/fixtures/TestFileSystem.ts`), rooted at `PATHS.ROOT` (`test/fixtures/paths.fixture.ts`); `File` fixtures supply the mime type. Tests use no real files.
- For `EnvironmentConfigurator` only the failure cases are tested; the not-loaded case uses a file that exists in the `TestFileSystem` but not on disk. `LocalConfigurationManager` is not tested.
- Stub variables with `vi.stubEnv()` and call `vi.unstubAllEnvs()` in `afterEach`, so a failing assertion can't leak them into other tests.
- Assert errors with `await expect(promise).rejects.toEqual(new <ErrorClass>(...))`.
