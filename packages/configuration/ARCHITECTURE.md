
# @jitar/configuration — Architecture

High-level architecture of the configuration package. For constraints, error messages and testing notes, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Loads an optional **environment file** (`.env`) into `process.env`.
- Reads JSON configuration files, replaces `${VAR}` placeholders with environment values, and **validates** the result.
- Produces two immutable configuration objects:
  - **`RuntimeConfiguration`** — project layout and build settings (`jitar.json`, all fields have defaults).
  - **`ServiceConfiguration`** — settings for one running service (gateway, worker, proxy, …; no defaults).
- Private package: only consumed inside the monorepo.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>BuildApp, StartServer"]
        VITE["@jitar/plugin-vite<br/>(via jitar)"]
        JIT["jitar<br/>re-exports LocalConfigurationManager"]
    end

    subgraph TypeConsumers["Type consumers"]
        BUILD["@jitar/build<br/>RuntimeConfiguration"]
        RT["@jitar/runtime<br/>ServerBuilder"]
    end

    subgraph CONF["@jitar/configuration"]
        LCM[LocalConfigurationManager]
        TYPES["RuntimeConfiguration<br/>ServiceConfiguration + sub-types"]
    end

    subgraph Dependencies
        SO["@jitar/sourcing<br/>FileManager, LocalFileManager"]
        VA["@jitar/validation<br/>Validator, ValidationScheme"]
        DE["dotenv"]
    end

    CLI --> LCM
    VITE --> JIT --> LCM
    BUILD -.-> TYPES
    RT -.-> TYPES
    CLI -.-> TYPES
    LCM --> SO & VA & DE
```

- **Behavior** leaves the package through a single class: `LocalConfigurationManager`.
- **Types** leave the package for the consumers that receive a configuration (build, runtime, CLI).
- Typical call order for a consumer: `configureEnvironment()` → `getRuntimeConfiguration()` → `getServiceConfiguration()`; the environment must be loaded first because the readers interpolate `process.env`.

## Layered structure

```mermaid
flowchart TB
    subgraph Entry["Entry (src/*.ts)"]
        LCM[LocalConfigurationManager]
        CM[ConfigurationManager]
    end

    subgraph Features["Feature modules"]
        direction LR
        subgraph Env["environment/"]
            EC[EnvironmentConfigurator]
        end
        subgraph Run["runtime/"]
            RCB[RuntimeConfigurationBuilder]
            RCD["definitions/<br/>RuntimeConfiguration"]
        end
        subgraph Svc["service/"]
            SCB[ServiceConfigurationBuilder]
            SCD["definitions/<br/>ServiceConfiguration + sub-types"]
        end
    end

    subgraph Shared["utils/"]
        CR[ConfigurationReader]
    end

    subgraph Ext["External"]
        FM["FileManager<br/>(@jitar/sourcing)"]
        V["Validator<br/>(@jitar/validation)"]
        DOT[dotenv]
    end

    LCM -- extends --> CM
    CM --> EC & RCB & SCB
    RCB --> RCD
    SCB --> SCD
    RCB & SCB --> CR
    RCB & SCB --> V
    CR --> FM
    EC --> FM
    EC --> DOT
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/*.ts` | Facade with the public API; composes the components around one `FileManager` |
| Environment | `src/environment/` | Load a given `.env` file via `dotenv` |
| Runtime | `src/runtime/` | Build `RuntimeConfiguration` (defaults + validation + `meta`) |
| Service | `src/service/` | Build `ServiceConfiguration` (validation + `meta`) |
| Shared | `src/utils/` | Read JSON files and interpolate environment variables |
| Errors | `*/errors/` | One class per failure, co-located with the code that throws it |

- **Feature folders are siblings**: `runtime/` and `service/` share the same shape (`ConfigurationBuilder.ts`, `definitions/`, `errors/`, `index.ts`) and only depend on `utils/`; they never depend on each other.
- **Barrel exports**: each folder has an `index.ts` that re-exports with a **feature prefix** (`Configurator` → `EnvironmentConfigurator`, `ConfigurationBuilder` → `RuntimeConfigurationBuilder` / `ServiceConfigurationBuilder`), so file names stay short while exported names are unique.
- **Minimal public surface**: `src/index.ts` exports only `LocalConfigurationManager` and the types other packages need. `ConfigurationManager`, the builders, the reader and the error classes stay internal.
- **Tests mirror `src/`** under `test/`, with fixtures per feature folder.

## Configuration model

```mermaid
classDiagram
    class RuntimeConfiguration {
        source
        target
        segments
        resources
        build.ignore: string[]
        meta
    }
    class ServiceConfiguration {
        setUp?, tearDown?: string[]
        middleware?, healthChecks?: string[]
        http?
        gateway? / proxy? / repository?
        standalone? / worker? / remoteWorker?
        meta
    }
    class Meta {
        root
        configFile
    }
    class HttpConfiguration {
        host?
        port?
        bodyLimit?
        proxied?
        fileCacheControl?
        rpcCacheControl?
    }
    class GatewayConfiguration {
        monitorInterval?
        trustKey?
    }
    class ProxyConfiguration {
        gateway
        repository
    }
    class RepositoryConfiguration {
        directoryIndex?
        fallback?
        assetRoot?
        assets?
    }
    class WorkerConfiguration {
        gateway?
        segments
        trustKey?
        reportInterval?
    }
    class RemoteWorkerConfiguration {
        unavailableThreshold?
        stoppedThreshold?
    }
    class StandaloneConfiguration {
        RepositoryConfiguration
        + segments
    }

    RuntimeConfiguration *-- Meta
    ServiceConfiguration *-- Meta
    ServiceConfiguration *-- HttpConfiguration
    ServiceConfiguration *-- GatewayConfiguration
    ServiceConfiguration *-- ProxyConfiguration
    ServiceConfiguration *-- RepositoryConfiguration
    ServiceConfiguration *-- StandaloneConfiguration
    ServiceConfiguration *-- WorkerConfiguration
    ServiceConfiguration *-- RemoteWorkerConfiguration
    StandaloneConfiguration ..> RepositoryConfiguration : extends
    StandaloneConfiguration ..> WorkerConfiguration : picks segments
```

- **Plain `readonly` types**, not classes: configurations are data passed to other packages.
- **`meta` is added by the builder**, never read from the file: `root` (absolute root path of the `FileManager`) and `configFile` (the file name used).
- **Service types are all optional here**: that exactly one service type is set is checked by `ServerBuilder` in `@jitar/runtime`.
- **`StandaloneConfiguration` is composed**, both as a type (`RepositoryConfiguration & Pick<WorkerConfiguration, 'segments'>`) and as a scheme (spread + pick), so the two never drift apart.
- `remoteWorker` (health thresholds for remote workers) and `http` (HTTP server settings) are cross-cutting sections, not service types.
- **No service URL**: the address of a service is transport knowledge, so it lives in the `http` section as `host` and `port`, both optional. This package applies no defaults for them: the host of the server (the CLI `start` command) does, and builds the service URL from them. `host` is only the address other services use to reach this one; the server listens on all interfaces.

## Pipelines

### Environment

```mermaid
flowchart TD
    A["configure(filename?)"] --> B{filename given?}
    B -- no --> Z[do nothing]
    B -- yes --> C{"FileManager.exists?"}
    C -- no --> E1[throw EnvironmentFileNotFound]
    C -- yes --> D["dotenv.config({ path, quiet })"]
    D --> F{result.error?}
    F -- yes --> E2["throw EnvironmentFileNotLoaded<br/>(cause = dotenv error)"]
    F -- no --> OK[process.env updated]
```

- **No default `.env`**: nothing is loaded unless a file is given; a given file must exist.
- Existence is checked through the `FileManager`, but `dotenv` reads the absolute path from the **local** file system.

### Reading a configuration file (`ConfigurationReader`)

```mermaid
flowchart LR
    F[(file)] --> R["FileManager.read()"] --> T{"mime type<br/>includes json?"}
    T -- no --> E1[InvalidConfigurationFile]
    T -- yes --> I["replace ${VAR}<br/>in raw text"]
    I -- "var not set" --> E2[EnvironmentVariableNotSet]
    I --> P["JSON.parse"]
    P -- "SyntaxError" --> E3["InvalidConfigurationContent<br/>(cause)"]
    P --> O["Record&lt;string, unknown&gt;"]
```

- **Interpolation on raw text** (before parsing): allows non-string values (`"port": ${PORT}`); values are JSON-escaped so quotes and backslashes keep the JSON valid.
- **Missing variable fails**: never resolved to an empty or placeholder value (protects secrets such as `trustKey`).
- **Known limits, accepted on purpose** (see `AGENTS.md`): no escape syntax, any text between `${` and `}` is a name, keys are interpolated too.
- The reader does **not** check existence; that decision belongs to the builders (`exists()` is exposed for them).

### Building (`RuntimeConfigurationBuilder` / `ServiceConfigurationBuilder`)

```mermaid
sequenceDiagram
    participant C as Consumer
    participant CM as ConfigurationManager
    participant B as *ConfigurationBuilder
    participant R as ConfigurationReader
    participant V as Validator

    C->>CM: get*Configuration(filename?)
    CM->>B: build(filename?)
    B->>R: exists(filename)
    alt file missing
        B-->>C: runtime + default file → {} (all defaults)<br/>otherwise → ConfigurationFileNotFound
    else file exists
        B->>R: read(filename)
        R-->>B: raw object
    end
    B->>V: validate(content, validationScheme)
    alt invalid
        B-->>C: Runtime/ServiceConfigurationInvalid
    end
    B->>B: createConfiguration (defaults + meta)
    B-->>C: configuration
```

| | Runtime | Service |
| --- | --- | --- |
| Filename | optional, defaults to `./jitar.json` | required |
| Missing default file | `{}` → all defaults | n/a |
| Missing given file | `ConfigurationFileNotFound` | `ConfigurationFileNotFound` |
| Defaults | `DefaultValues` (`./src`, `./dist`, `./segments`, `./resources`, `[]`) | none, content passed through |
| Invalid | `RuntimeConfigurationInvalid` | `ServiceConfigurationInvalid` |

## Key patterns

### Facade + template subclass (file manager injection)

```mermaid
classDiagram
    class ConfigurationManager {
        +constructor(fileManager: FileManager)
        +configureEnvironment(filename?)
        +getRuntimeConfiguration(filename?)
        +getServiceConfiguration(filename)
    }
    class LocalConfigurationManager {
        +constructor(rootPath = './')
    }
    class FutureRemoteConfigurationManager {
        <<possible>>
    }
    ConfigurationManager <|-- LocalConfigurationManager
    ConfigurationManager <|-- FutureRemoteConfigurationManager
    LocalConfigurationManager ..> LocalFileManager : creates
```

- `ConfigurationManager` depends on the abstract `FileManager`, not on the local file system.
- Each `*ConfigurationManager` subclass only decides **which** `FileManager` to create; all behavior lives in the base class.
- The same injection makes the package testable with an in-memory file system.

### Constructor composition

- `ConfigurationManager` creates **one** `ConfigurationReader` and **one** `Validator` and shares them between both builders.
- All collaborators are passed through constructors and stored in `readonly #private` fields; no globals, no static state (except `process.env`).
- Public methods are thin delegations; work is split into private `#read` / `#assert*` / `#create*` steps, ordered by call order.

### Definition files (type + scheme + defaults)

```mermaid
flowchart LR
    subgraph File["definitions/XConfiguration.ts"]
        T["type XConfiguration<br/>(export default)"]
        S["validationScheme<br/>(named export)"]
        D["DefaultValues<br/>(named export, runtime only)"]
    end
    S --> VAL["Validator.validate()"]
    T --> OUT["builder return type"]
    D --> OUT
```

- Type, validation scheme and defaults for one configuration live in **one file**, so a field is added in one place.
- Nested sections are validated by embedding sub-schemes as `{ type: 'group', fields: subScheme }`.
- Fields are optional in the scheme unless `required: true`; the TypeScript type mirrors that with `?`.
- Numbers that a consumer can only use within a range carry `minimum` / `maximum` in the scheme, so the user gets the error at start-up instead of odd runtime behavior. Shared limits are a constant in `definitions/` (e.g. `IntervalLimits` for `monitorInterval` and `reportInterval`, which become `setTimeout` delays, and `PortLimits` for `http.port`, which excludes `0` because the service address must name the port).

### Validate, then shape

- Validation runs on the **raw** parsed object, before defaults are applied; error messages therefore refer to what is in the file.
- Shaping happens afterwards: the runtime builder fills defaults field by field (`??`), the service builder spreads the content and adds `meta`.
- Copies are made for mutable defaults (`[...DefaultValues.BUILD_IGNORE]`), so callers can't change shared constants.

### Error handling

```mermaid
flowchart LR
    subgraph utils
        U1[ConfigurationFileNotFound]
        U2[InvalidConfigurationFile]
        U3[EnvironmentVariableNotSet]
        U4[InvalidConfigurationContent]
    end
    subgraph environment
        E1[EnvironmentFileNotFound]
        E2[EnvironmentFileNotLoaded]
    end
    subgraph runtime
        R1[RuntimeConfigurationInvalid]
    end
    subgraph service
        S1[ServiceConfigurationInvalid]
    end
    U1 & U2 & U3 & U4 & E1 & E2 & R1 & S1 --> C["Consumer (CLI / Vite plugin)"]
```

- One class per failure, extending `Error` directly; every message names the file (and placeholder where relevant).
- **No wrapping**: errors surface to the consumer as-is; third-party errors (`SyntaxError`, `dotenv` error) are attached as `{ cause }`.
- Validation errors list every problem, one per line (`'\n => '` separator), in the same layout for runtime and service.
- Errors are co-located with their thrower; `ConfigurationFileNotFound` lives in `utils/` because both builders throw it.

### Testing

```mermaid
flowchart LR
    F["files.fixture.ts<br/>(File objects + mime type)"] --> TFS["TestFileSystem<br/>(in-memory, '/' paths)"] --> FM["real FileManager<br/>(@jitar/sourcing)"] --> SUT["Reader / Builder / Manager"]
```

- The **real** `FileManager` runs on an in-memory `TestFileSystem`, so path resolution and missing-file behavior are the production ones.
- Fixtures per feature folder build ready-to-use instances (`configurationBuilders.fixture.ts`, …), including an empty file system for the default-file case.
- `vi.stubEnv()` / `vi.unstubAllEnvs()` (in `afterEach`) for interpolation tests.
- Not unit tested: `LocalConfigurationManager` (only creates a `LocalFileManager`) and the success path of `EnvironmentConfigurator` (`dotenv` reads from disk).

## Design decisions

- **Fail loudly on anything given explicitly** — a given environment or configuration file must exist, and every used variable must be set; a typo should never silently fall back to defaults.
- **Defaults only for the runtime configuration** — a project without `jitar.json` works out of the box; a service has no sensible defaults.
- **Builders own the "missing file" decision** — the reader stays a plain read/interpolate/parse utility.
- **No default `.env` file** — matches Node.js behavior; callers pass their optional setting straight through instead of checking for `undefined`.
- **Simple interpolation on raw JSON** — keeps the format predictable and supports non-string values; its limits are a format decision, not bugs.
- **Service-type exclusivity is checked elsewhere** — this package validates shape, `@jitar/runtime` validates semantics.
- **Export only what is used** — sub-types like `HttpConfiguration` and `RemoteWorkerConfiguration` are not re-exported from the entry point until another package needs them.
