
# @jitar/cli — Architecture

High-level architecture of the cli package. For exports, conventions, error messages and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Turns the **command line** of the `jitar` executable into a call of one **command**: `help`, `about`, `version`, `init`, `build` or `start`.
- Parses the arguments, resolves **aliases** (`--help`, `-v`, ...), checks the given **options** against the command's declaration and runs the command.
- Does no real work itself: `init`, `build` and `start` delegate to `@jitar/init`, `@jitar/build`, `@jitar/runtime` and `@jitar/http`.
- Used only by the `jitar` package, which bundles it into its `dist/cli.js` executable.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        BIN["jitar<br/>src/cli.ts (bin: jitar)"]
    end

    subgraph CLI["@jitar/cli"]
        C[Cli]
    end

    subgraph Dependencies
        IN["@jitar/init<br/>InitManager"]
        BU["@jitar/build<br/>BuildManager"]
        CO["@jitar/configuration<br/>LocalConfigurationManager"]
        RU["@jitar/runtime<br/>ServerBuilder"]
        HT["@jitar/http<br/>HttpServerBuilder, HttpRemoteBuilder"]
        SO["@jitar/sourcing<br/>LocalSourcingManager"]
        LO["@jitar/logging<br/>LogLevelParser, Logger"]
    end

    BIN -- "new Cli(version)<br/>start()" --> C
    C --> IN & BU & CO & RU & HT & SO & LO
```

- **`Cli`** — the only export. Constructed with the Jitar version number and the arguments (default `process.argv`); `start()` runs the requested command.
- **`jitar/src/cli.ts`** — reads the version from the `jitar` package's own `package.json`, starts the `Cli`, and logs any error with `Logger.fatal` and `process.exitCode = 1`.
- **Node.js only** — uses `process` (arguments, signals, exit code) and `node:path`; not reachable from `jitar/src/client.ts`.
- **Private package** — not published on its own; Rollup bundles it into the `jitar` package.

## Structure

```mermaid
flowchart TB
    subgraph Entry["Entry — src/*.ts"]
        C[Cli]
        CR[CommandRunner]
        AP[ArgumentProcessor]
    end

    subgraph Commands["commands/"]
        SH[ShowHelp]
        SA[ShowAbout]
        SV[ShowVersion]
        IA[InitApp]
        BA[BuildApp]
        SS[StartServer]
    end

    subgraph Utils["utils/"]
        OV[OptionValidator]
        RSL[RuntimeSettingsLoader]
    end

    subgraph Shared["shared"]
        DEF["definitions/<br/>CommandAliases, RuntimeOptions"]
        TY["types/ + interfaces/<br/>Option, RuntimeSettings, Command"]
        ER[errors/]
    end

    C --> AP
    C --> CR
    CR --> OV
    CR --> SH & SA & SV & IA & BA & SS
    BA & SS --> RSL

    Entry -.-> Shared
    Commands -.-> Shared
    Utils -.-> Shared
```

| Component | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/*.ts` | `Cli` resolves the command name; `CommandRunner` holds the commands and runs one; `ArgumentProcessor` parses the arguments |
| Commands | `src/commands/` | One class per command; reads its arguments and calls its collaborators |
| Utils | `src/utils/` | `OptionValidator` (checks options before a command runs), `RuntimeSettingsLoader` (shared loading for `build` and `start`) |
| Definitions | `src/definitions/` | `CommandAliases` (flag → command), `RuntimeOptions` (options shared by `build` and `start`) |
| Types | `src/interfaces/`, `src/types/` | `Command` contract, `Option` declaration, `RuntimeSettings` result |
| Errors | `src/errors/` | One class per argument or command failure |

- **One direction**: `Cli` → `CommandRunner` → commands → utils; commands never know about each other, except `ShowHelp`, which reads the shared command set.
- **Single export**: `index.ts` exports only `Cli`; commands, the processor and the errors stay internal.
- **Tests mirror `src/`**: `test/` for the entry classes, `test/commands/` and `test/utils/`, each with its own `fixtures/`.

## Command model

```mermaid
classDiagram
    class Command {
        <<interface>>
        name: string
        description: string
        options: Option[]
        execute(args) Promise~void~
    }
    class Option {
        <<type>>
        key: string
        required: boolean
        defaultValue?: unknown
        description: string
    }
    class ArgumentProcessor {
        getCommand()
        containsKey(key) boolean
        getOptionKeys() string[]
        getRequiredArgument(name) string
        getOptionalArgument(name, defaultValue?)
    }
    class CommandRunner {
        run(name, args) Promise~void~
    }
    class RuntimeSettings {
        <<type>>
        configuration: RuntimeConfiguration
        logLevel?: LogLevel
    }

    Command *-- Option
    Command ..> ArgumentProcessor : execute(args)
    CommandRunner o-- Command : Set~Command~
    Command <|.. ShowHelp
    Command <|.. ShowAbout
    Command <|.. ShowVersion
    Command <|.. InitApp
    Command <|.. BuildApp
    Command <|.. StartServer
    ShowHelp o-- Command : same Set~Command~
    BuildApp ..> RuntimeSettings
    StartServer ..> RuntimeSettings
```

- **Name is identity**: `CommandRunner.run` finds a command by its `name`; aliases are resolved before, in `Cli`.
- **Options are declarations**: `options` drives both `ShowHelp` and `OptionValidator`; a command reads only options it declares.
- **Options vs. positional arguments**: only keys starting with `--` are options (`getOptionKeys()`). Plain arguments (`help build`) are keys without a value; a declaration like `[command]` of `help` is positional and only shown in the help.
- **Defaults are documentation**: `defaultValue` is printed by `ShowHelp`; the default itself is applied by the collaborator (`--config`, `--log-level`) or by the command (`--location`).
- **All values are strings**: `getOptionalArgument` returns `string`, or `string | undefined` without a default; a command parses a value itself (`--log-level` through `LogLevelParser`).

## Flows

### Running a command (`Cli.start`)

```mermaid
sequenceDiagram
    participant J as jitar/src/cli.ts
    participant C as Cli
    participant AP as ArgumentProcessor
    participant CR as CommandRunner
    participant OV as OptionValidator
    participant X as Command

    J->>C: new Cli(version)
    C->>AP: new ArgumentProcessor(process.argv)
    C->>CR: new CommandRunner(version)
    J->>C: start()
    C->>AP: getCommand()
    C->>C: undefined → 'help', alias → command name
    C->>CR: run(name, args)
    alt no command with that name
        CR-->>J: throw CommandNotFound
    else found
        CR->>OV: validate(command, args)
        CR->>X: execute(args)
    end
```

- **Default command**: no command name gives `help` (`DEFAULT_COMMAND`).
- **Validate before run**: an invalid option fails before the command reads a file or prints anything.
- **Errors surface in the executable**: nothing in this package catches the errors of a command; `jitar/src/cli.ts` logs them.

### Parsing arguments (`ArgumentProcessor`)

```mermaid
flowchart TD
    A["argument (from index 3)"] --> B{"contains '='?"}
    B -- yes --> KV["key = before first '='<br/>value = after it"]
    B -- no --> O{"starts with '--'<br/>and next does not?"}
    O -- yes --> NX["key = argument<br/>value = next argument (skipped)"]
    O -- no --> K["key without value"]
```

- **Command at index 2**: `COMMAND_INDEX` skips the `node` binary and the script path.
- **First `=` only**: values may contain `=` (`--env-file=a=b` gives `a=b`).
- **Value starting with `--`**: needs the `=` form, because a next argument starting with `--` is read as a new option.
- **Trimmed**: keys and values are trimmed.

### Validating options (`OptionValidator`)

```mermaid
flowchart TD
    G["each given option key"] --> D{declared?}
    D -- no --> E1[throw UnknownOption]
    D -- yes --> V{has a value?}
    V -- no --> E2[throw MissingOptionValue]
    V -- yes --> R["each declared required option<br/>(starting with '--')"]
    R --> P{given?}
    P -- no --> E3[throw MissingArgument]
    P -- yes --> OK[valid]
```

- **Every option takes a value**: there are no boolean flags; an option without a value is an error.
- **Positional arguments are not checked**: plain arguments and declarations without `--` pass through.

### Building and starting (`BuildApp`, `StartServer`)

```mermaid
sequenceDiagram
    participant SS as StartServer
    participant RSL as RuntimeSettingsLoader
    participant CM as LocalConfigurationManager
    participant SB as ServerBuilder
    participant HB as HttpServerBuilder
    participant HS as HttpServer

    SS->>SS: getRequiredArgument('--service')
    SS->>RSL: load(args)
    RSL->>RSL: parse --log-level
    RSL->>CM: configureEnvironment(--env-file)
    RSL->>CM: getRuntimeConfiguration(--config)
    RSL-->>SS: { configuration, logLevel }
    SS->>CM: getServiceConfiguration(--service)
    SS->>SS: url = http://host:port (defaults localhost:3000)
    SS->>SB: build(serviceConfiguration, url, LocalSourcingManager(target), logLevel)
    SB-->>SS: Server
    SS->>HB: build(server, httpConfiguration)
    HB-->>SS: HttpServer
    SS->>SS: listen to SIGINT / SIGTERM, print banner
    SS->>HS: start()
```

- **`BuildApp`** runs the same `RuntimeSettingsLoader.load(args)` and passes the result to `BuildManager.build(configuration, logLevel)`.
- **Log level first**: an invalid log level (`InvalidLogLevel` from `@jitar/logging`) is reported before any file is read.
- **Service after environment**: the service configuration is read after `configureEnvironment`, because it may use environment variables.
- **Host vs. port**: the host only forms the service URL other services use; `HttpServer` gets only the port and listens on all interfaces.

### Server shutdown (`StartServer`)

```mermaid
stateDiagram-v2
    [*] --> Running: httpServer.start()
    Running --> Stopping: SIGINT / SIGTERM
    Stopping --> Stopped: httpServer.stop() resolves
    Stopping --> Failed: stop() rejects
    Failed --> [*]: Logger.fatal, exitCode = 1
    Stopping --> [*]: second signal, process.exit(1)
    Stopped --> [*]
```

- **One handler for both signals**: `SHUTDOWN_SIGNALS` covers Ctrl+C and the `SIGTERM` of `docker stop`, Kubernetes, systemd and process managers.
- **`#isShuttingDown`**: a listener replaces Node's default exit, so the second signal forces the exit for a stop that hangs.
- **Own error reporting**: the handler runs outside the `try` of `jitar/src/cli.ts`, so `StartServer` logs a failing stop with its own `Logger`.

## Key patterns

### Command registry (`CommandRunner`)

- **Explicit registration**: the constructor creates every command and adds it to a `Set<Command>`; no dynamic imports, no reflection.
- **Shared set**: `ShowHelp` receives the same set, so it lists exactly the registered commands, itself included.
- **Linear lookup**: `run` walks the set by `name`; the set is small and fixed.

### Injected collaborators with real defaults

```mermaid
flowchart LR
    CR[CommandRunner] -- "new BuildApp()" --> BA[BuildApp]
    T[tests] -- "new BuildApp(memory doubles)" --> BA
    BA --> D["configurationManager = new LocalConfigurationManager()<br/>buildManager = new BuildManager()"]
```

- **Constructor defaults**: `InitApp`, `BuildApp` and `StartServer` take their collaborators as constructor arguments with the real ones as defaults, so `CommandRunner` creates them without arguments and tests pass memory doubles.
- **Configuration as method argument**: collaborators exist before the configuration is read, so whatever depends on it goes into a method call (`BuildManager.build`, `ServerBuilder.build`), not into a constructor.
- **Plain values stay local**: `StartServer` creates the `LocalSourcingManager` itself, because it needs the runtime `target`.

### Shared runtime options (`RuntimeOptions`, `RuntimeSettingsLoader`)

- **One declaration**: `build` and `start` spread `RuntimeOptions` (`--env-file`, `--config`, `--log-level`) into their `options`.
- **One loader**: both read those options through `RuntimeSettingsLoader`, so the order (log level, environment, configuration) is defined in one place.

### Error handling

```mermaid
flowchart LR
    E1["CommandNotFound<br/>UnknownOption<br/>MissingOptionValue<br/>MissingArgument"] --> J["jitar/src/cli.ts<br/>Logger.fatal, exitCode = 1"]
    E2["errors of collaborators<br/>(BuildFailed, InvalidLogLevel, ...)"] --> J
    E3["stop() failure in a signal handler"] --> L["StartServer<br/>Logger.fatal, exitCode = 1"]
```

- **Four errors**: one class per failure, extending `Error` directly; messages of `CommandNotFound` and `UnknownOption` point to `jitar help`.
- **No wrapping**: errors of the CLI and of its collaborators propagate unchanged to the executable.
- **`MissingArgument` twice**: thrown by `OptionValidator` for a missing required option, and by `ArgumentProcessor.getRequiredArgument` as a safety net.

## Testing approach

```mermaid
flowchart LR
    subgraph Doubles["test/commands/fixtures/"]
        MCM[MemoryConfigurationManager]
        MBM[MemoryBuildManager]
        MIM[MemoryInitManager]
        MSB[MemoryServerBuilder]
        MHB["MemoryHttpServerBuilder<br/>→ MemoryHttpServer"]
        LG["Logger + MemoryWriter"]
        SL[SignalListeners]
    end
    MC["MemoryConsole<br/>(vi.stubGlobal)"]

    Doubles --> CMD["commands/*.spec.ts"]
    MCM --> RSLT["utils/RuntimeSettingsLoader.spec.ts"]
    MC --> CMD
    MC --> ENT["Cli / CommandRunner specs<br/>(real commands)"]
```

- **Doubles extend the real classes**: each memory double subclasses its collaborator and records what it got; nothing reads files, builds or listens on a port.
- **Console as output**: `console` is replaced with a `MemoryConsole`, so the printed lines are asserted.
- **Real signal listeners, isolated**: `SignalListeners` snapshots the `SIGINT` / `SIGTERM` listeners before each `StartServer` test and removes the added ones after; tests call the added listener directly.
- **Entry classes through real commands**: `Cli` and `CommandRunner` are not injectable, so their specs use the commands that need no collaborators (`help`, `about`, `version`).

## Design decisions

- **Version from the `jitar` package** — `jitar/src/cli.ts` reads its own `package.json` and passes the version to `new Cli(version)`; this package reads no `package.json`, so the version does not depend on where Rollup puts the code.
- **Declarations are the contract** — options are validated against `options` before `execute`, so the help and the accepted options can't drift apart; the price is that every new option must be declared first.
- **Aliases in a `Map`** — `CommandAliases` maps the flags users try first (`--help`, `-h`, `--version`, `-v`); a `Map` keeps inherited object keys like `constructor` from counting as an alias.
- **Two option forms** — `--key=value` and `--key value` are both accepted; a value starting with `--` needs the `=` form.
- **Transport-agnostic runtime** — a service configuration has no `url`; `StartServer` builds it from the `http` section and passes it to `ServerBuilder`, so only the CLI knows the runtime runs over HTTP.
- **Graceful shutdown on `SIGTERM`** — without a listener Node.js exits at once, skipping tearDown scripts and the deregistration of a worker at its gateway; a second signal forces the exit.
- **Next steps from the location** — `InitApp` prints `cd <location>/<name>` (`path.join`), because the project is created inside `--location`, not in the current folder.
