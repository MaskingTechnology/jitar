# @jitar/cli

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the CLI package. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the command routing, the argument parsing, the option validation or a command's collaborators: it holds the context, command model, flows, key patterns and design decisions.

## Purpose

This package provides the command-line interface for the Jitar runtime. It parses command-line arguments, routes to the appropriate command handler, and delegates to other packages (`@jitar/build`, `@jitar/init`, `@jitar/runtime`, `@jitar/http`) for actual work.

The single exported entry point is `Cli`, which takes the Jitar version number and the arguments (default `process.argv`), extracts the command name and arguments, and delegates to `CommandRunner`.

## Exports

| Exported Symbol | Type | Description |
| --- | --- | --- |
| `Cli` | class | Main entry point; constructed with the Jitar version number and the arguments (default `process.argv`), and creates a `CommandRunner` with that version; `start()` parses the arguments via `ArgumentProcessor` and runs the requested command through `CommandRunner` |

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/build` | `BuildManager` — invoked by the `build` command |
| `@jitar/configuration` | `LocalConfigurationManager`, `RuntimeConfiguration`, `ServiceConfiguration` — loaded by `build` and `start` commands |
| `@jitar/http` | `HttpServerBuilder`, `HttpServer`, `HttpRemoteBuilder`, `HttpConfiguration` — used by the `start` command |
| `@jitar/init` | `InitManager` — invoked by the `init` command |
| `@jitar/logging` | `LogLevel`, `LogLevelParser` — parsed by `build` and `start` commands; `Logger` — reports a failing stop in the `start` command |
| `@jitar/runtime` | `ServerBuilder` — used by the `start` command |
| `@jitar/sourcing` | `LocalSourcingManager` — used by the `start` command |


## Package structure

```
src/
├── Cli.ts                    ← Main entry point; takes the version number and the arguments (default process.argv), delegates to CommandRunner
├── CommandRunner.ts          ← Registry of commands; routes by name to the correct handler
├── ArgumentProcessor.ts      ← Parses process.argv into command name + key/value map
├── index.ts                  ← Re-exports Cli
├── interfaces/
│   └── Command.ts            ← Interface defining name, description, options, execute()
├── types/
│   ├── Option.ts             ← Type describing a command option (key, required, defaultValue, description)
│   └── RuntimeSettings.ts    ← Type returned by RuntimeSettingsLoader (runtime configuration, log level)
├── definitions/
│   ├── CommandAliases.ts     ← Flags mapped to commands (--help / -h, --version / -v)
│   └── RuntimeOptions.ts     ← The --env-file, --config and --log-level options shared by build and start
├── utils/
│   ├── OptionValidator.ts    ← Checks the given options against the declared options of a command
│   └── RuntimeSettingsLoader.ts ← Reads the runtime options, configures the environment, loads the runtime configuration
├── commands/                 ← Concrete command implementations
│   ├── BuildApp.ts           ← Builds the application (delegates to BuildManager)
│   ├── InitApp.ts            ← Initializes a new project from a template (delegates to InitManager)
│   ├── ShowAbout.ts          ← Prints Jitar information
│   ├── ShowHelp.ts           ← Lists commands or shows details for a specific command
│   ├── ShowVersion.ts        ← Prints the version number it received
│   └── StartServer.ts        ← Starts the HTTP server (delegates to ServerBuilder and HttpServerBuilder)
└── errors/
    ├── CommandNotFound.ts    ← Thrown when an unknown command is requested
    ├── MissingArgument.ts    ← Thrown when a required argument is missing
    ├── MissingOptionValue.ts ← Thrown when an option is given without a value
    └── UnknownOption.ts      ← Thrown when a command does not declare a given option
```

## Architecture

### Overview

#### Core Infrastructure

| Component | Responsibility |
| --- | --- |
| `Cli` | Entry point. Parses the arguments (default `process.argv`) via `ArgumentProcessor`, defaults to `'help'` if no command given, resolves the `CommandAliases`, calls `CommandRunner.run()` |
| `Command` | Interface with `name`, `description`, `options` (array of `Option`), and `execute(args: ArgumentProcessor): Promise<void>` |
| `CommandRunner` | Registry holding all commands in a `Set<Command>`. Constructor registers all command instances. `run(name, args)` iterates to find the matching command by `name` and validates the options (`OptionValidator`) and calls `execute()` |
| `ArgumentProcessor` | Extracts the command name from `process.argv[2]` (index 0 = node, 1 = script). Parses remaining args as `key=value` or `--key value` pairs into a `Map<string, string \| undefined>` (`undefined` for an option without a value). Provides `getRequiredArgument(name)` (throws `MissingArgument` if absent) and `getOptionalArgument(name, defaultValue?)` (`string \| undefined`, or `string` with a default) |
| `Option` | Type: `{ key, required, defaultValue?, description }` — describes a command's expected options |

#### Commands

| Command | Name | Options | Delegates To |
| --- | --- | --- | --- |
| `ShowHelp` | `help` | `[command]` (optional) — command name to show details for | None (lists all registered commands) |
| `ShowAbout` | `about` | none | None |
| `ShowVersion` | `version` | none | The version number from its constructor |
| `InitApp` | `init` | `--name` (required), `--template` (required: `react`, `vue`, `backend`), `--location` (optional, default `'./'`) | `InitManager` from `@jitar/init` |
| `BuildApp` | `build` | `--env-file` (optional), `--config` (optional, default `'jitar.json'`), `--log-level` (optional: `info`, `debug`, `warn`, `error`, `fatal`; default `'info'`) | `BuildManager` from `@jitar/build` |
| `StartServer` | `start` | `--service` (required), `--env-file` (optional), `--config` (optional, default `'jitar.json'`), `--log-level` (optional; default `'info'`) | `ServerBuilder` from `@jitar/runtime`, `HttpServerBuilder` from `@jitar/http` |

### Decisions

- **Command routing**: `CommandRunner` registers all commands in its constructor. No dynamic imports or reflection — commands are explicitly instantiated and added.
- **Default command**: If no command is provided, `Cli.start()` defaults to `'help'` (`DEFAULT_COMMAND`).
- **Command aliases**: `Cli` maps `--help` / `-h` to `help` and `--version` / `-v` to `version` (`definitions/CommandAliases.ts`), because those are what most users try first. The table is a `Map`, so an inherited object key like `constructor` never counts as an alias. Any other unknown command fails with `CommandNotFound`, whose message points to `jitar help`.
- **Option validation**: before `execute`, `CommandRunner` checks the given options against the declared `options` of the command (`utils/OptionValidator.ts`): an undeclared option fails with `UnknownOption`, a declared option without a value with `MissingOptionValue` (every option takes a value), and a missing required option with `MissingArgument`. Only arguments starting with `--` are options (`ArgumentProcessor.getOptionKeys()`); plain arguments and declarations like `[command]` of `help` are positional and not checked. So the declarations are what the CLI accepts, not only the help text: add an option to `options` before reading it in `execute`. The defaults in the declarations are still only shown in the help; the other packages apply them.
- **Argument format**: CLI arguments use `key=value` syntax (e.g., `--name=myapp`) or, for options, `--key value` (e.g., `--name myapp`). With `=`, only the first `=` separates key and value, so values may contain `=` themselves (e.g., `--env-file=a=b` gives `a=b`). Without `=`, an argument starting with `--` takes the next argument as its value, unless that one starts with `--` too (then the option has no value; a value starting with `--` needs the `=` form). Plain arguments (without `--`) never take the next argument, so `help build` gives the key `build` without a value. Whitespace around key/value is trimmed.
- **Version resolution**: the `jitar` package owns the version, so `packages/jitar/src/cli.ts` reads its own `../package.json` (`createRequire`, relative to itself: one folder deep in both `src/` and `dist/`) and passes the version to `new Cli(version)`, which passes it through `CommandRunner` to `ShowVersion`. This package reads no `package.json`, so the version no longer depends on where Rollup puts the code, and there is no `'0.0.0'` fallback that could hide a wrong path.
- **Service address**: a service configuration has no `url`. `StartServer` builds the service URL as `http://<host>:<port>` from the `http` section (defaults `localhost` and `3000`, the `DEFAULT_HOST` / `DEFAULT_PORT` constants) and passes it to `ServerBuilder.build(configuration, url, sourcingManager, logLevel)`, so the runtime stays transport-agnostic. The host is only the address other services use to reach this one; `HttpServer` gets only the port and listens on all interfaces.
- **Server shutdown**: `StartServer` registers one handler for `SIGINT` (Ctrl+C) and `SIGTERM` (`docker stop`, Kubernetes, systemd and most process managers), the `SHUTDOWN_SIGNALS` constant, that calls `httpServer.stop()`. Without a `SIGTERM` listener Node.js would exit at once, skipping the tearDown scripts and the deregistration of a worker at its gateway. `#stopServer` awaits the stop: a failure is reported once with `Logger.fatal` (like `packages/jitar/src/cli.ts` does for other errors, because the signal handler runs outside its `try`) and sets `process.exitCode = 1`. A listener disables Node's default exit on the signal, so the `#isShuttingDown` flag makes a second signal end the process with `process.exit(1)`, for a stop that hangs (for example on a hanging tearDown script).
- **Banner**: `StartServer` prints an ASCII art banner before starting the server.

## Coding Conventions

Follow the repository-wide [CODING_STANDARDS.md](../../CODING_STANDARDS.md). Additional package-specific notes:

### Command Interface

- Every command **implements** the `Command` interface.
- `name` and `description` are **readonly public properties** (no getters, per CODING_STANDARDS).
- `options` is a **readonly public property** — an array of `Option` type values.
- `execute(args: ArgumentProcessor): Promise<void>` is the single method; it receives the argument processor and delegates to other packages.

### Argument Processing

- Arguments are parsed as `key=value` or `--key value` pairs from the arguments given to `Cli` (default `process.argv`; index 3 onward, after the command name). The key and value are trimmed.
- `getRequiredArgument(name)` throws `MissingArgument` if the key is not present.
- `getOptionalArgument(name)` returns the value or `undefined`; `getOptionalArgument(name, defaultValue)` (an overload with a string default) returns the value or the default, typed `string`. No generic and no cast: a value from the command line is always a string, and a command parses it itself (for example `--log-level` with `LogLevelParser`).
- The command name is always at `process.argv[COMMAND_INDEX]` where `COMMAND_INDEX = 2`.

### Command Implementation Patterns

- **Info-only commands** (`ShowAbout`, `ShowVersion`): `options = []`, simply print to `console`.
- **Help command** (`ShowHelp`): Receives the `Set<Command>` in its constructor so it can introspect all commands. Supports listing all commands or showing details for a specific one.
- **Delegating commands** (`BuildApp`, `InitApp`, `StartServer`): Extract arguments via `ArgumentProcessor` and call the collaborators they received in their constructor.
- **Runtime settings** (`BuildApp`, `StartServer`): both spread `RuntimeOptions` into their `options` and load the runtime through a `RuntimeSettingsLoader` (created in the constructor from the injected configuration manager): it reads `--env-file`, `--config` and `--log-level`, parses the log level first (so an invalid one is reported before any file is read), configures the environment and returns the runtime configuration with the log level. Change these steps there, not in a command. `StartServer` reads `--service` before, and the service configuration after it (the environment may be used in it).
- **Injected collaborators**: `Cli` and the delegating commands receive their collaborators through the constructor, with the real ones as default values, so `jitar/src/cli.ts` (which only passes the version number) and `CommandRunner` create them without other arguments and tests can pass memory versions:

  | Class | Constructor | Data from `execute` goes to |
  | --- | --- | --- |
  | `Cli` | `versionNumber`, `args = process.argv` (it creates the `CommandRunner` itself; tests run the real commands through it) | — |
  | `CommandRunner` | `versionNumber`, passed to `ShowVersion` (the commands themselves are created here, see Command routing) | — |
  | `InitApp` | `initManager` | `init(projectName, templateName, rootPath)` |
  | `BuildApp` | `configurationManager`, `buildManager` | `build(configuration, logLevel)` |
  | `StartServer` | `configurationManager`, `serverBuilder` (with an `HttpRemoteBuilder`), `httpServerBuilder`, `logger` (reports a failing stop) | `serverBuilder.build(configuration, url, sourcingManager, logLevel)`, `httpServerBuilder.build(server, configuration)` |

  - A collaborator is created once, before the configuration is read, so whatever depends on the configuration is a method argument, not a constructor argument (`BuildManager`, `ServerBuilder`). Keep it that way when adding a collaborator.
  - `StartServer` still creates the `LocalSourcingManager` itself, because it needs the runtime `target`; it is a plain value passed to the server builder.
  - The configuration manager is typed as `LocalConfigurationManager`, because `@jitar/configuration` does not export its `ConfigurationManager` base.
  - Test doubles live in `test/commands/fixtures/`: `MemoryInitManager`, `MemoryConfigurationManager` (returns fixed configurations, by service file name), `MemoryBuildManager`, `MemoryServerBuilder` and `MemoryHttpServerBuilder` (creates a `MemoryHttpServer` that never listens, and fails to stop when the builder got a stop error). Each records what it got. A `Logger` with a `MemoryWriter` from `@jitar/logging` (`loggers.fixture.ts`) keeps what a command logs.
- **Init next steps**: `InitApp` prints `cd <location>/<name>` (`path.join`), because the project is created inside the `--location`, not in the current folder.

### Error Handling

- All errors extend `Error` directly (never custom base classes).
- Error messages follow CODING_STANDARDS: indefinite articles for indefinite entities, present tense, named definite entities, and named values in single quotes.

### Code Style

- Allman brace style, with `allowSingleLine: true` for simple single-line cases.
- Open curly braces always go on the next line.
- Use `//` comments only for explaining the *why*, not the *what*.
- Use single quotes for strings. Use backticks with template expressions for concatenation.
- One trailing blank line at EOF.
- Unused parameters should be suppressed with `// eslint-disable-next-line @typescript-eslint/no-unused-vars` when the interface requires them but the implementation does not use them (e.g., `ShowAbout.execute`, `ShowVersion.execute`).

## Error Classes

| Class | Trigger | Message Pattern |
| --- | --- | --- |
| `CommandNotFound` | Unknown command name passed to `CommandRunner.run()` | ``Command '${name}' not found. Use 'jitar help' to list the commands`` |
| `MissingArgument` | A required option is missing (`OptionValidator`), or `ArgumentProcessor.getRequiredArgument()` is called with an absent key | ``Missing argument '${name}'`` |
| `MissingOptionValue` | A declared option given without a value (`OptionValidator`) | ``Missing value for option '${key}'`` |
| `UnknownOption` | An option the command does not declare (`OptionValidator`) | ``Unknown option '${key}' for command '${commandName}'. Use 'jitar help ${commandName}' to list its options`` |

## Testing

- Tests use **Vitest** (configured in `vitest.config.ts` with the `v8` coverage provider; coverage includes only `src/**/*.ts`, so fixtures are not counted).
- Run tests: `npm run test`
- Run with coverage: `npm run test-coverage`
- Test file convention: `<name>.spec.ts` placed in `test/` directory.
- Each test folder has its own `fixtures/` folder, re-exported via its `index.ts`: `test/fixtures/` for the specs in `test/` (`Cli`, `CommandRunner`, `ArgumentProcessor`), `test/commands/fixtures/` for the command specs (including the test doubles), and `test/utils/fixtures/` for the `RuntimeSettingsLoader` spec (which reuses the `MemoryConfigurationManager` of the command fixtures).
- `StartServer` tests take a `signalListeners` snapshot before each test and restore it after, so the shutdown listeners the command adds are called directly and never handle a real signal of the test process. They also restore `process.exitCode`, which a failing stop sets to 1. A second shutdown signal exits the process, so it is not tested.

## Build

- Build this package: `npm run build` (runs `tsc -p tsconfig.json`)
- Clean build artifacts: `npm run clean` (removes `dist/`)
- A full monorepo build: `npm run build:all` (handles inter-package build ordering via Turbo)

## Linting

- Lint: `npm run lint` (uses root `eslint.config.mjs` with `@typescript-eslint`, `eslint-plugin-jitar`)
- Note: `--fix` is not supported; fix issues manually.
- Always run `npm run lint` after modifying TypeScript files.

## Commands

| Command | Description |
| --- | --- |
| `npm run build` | Build the package (`tsc -p tsconfig.json`) |
| `npm run clean` | Remove `dist/` directory (`shx rm -rf dist`) |
| `npm run lint` | Lint the package (`eslint`, must pass before merging) |
| `npm run test` | Run all tests (`vitest run`) |
| `npm run test-coverage` | Run tests with coverage report (`vitest run --coverage`) |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
