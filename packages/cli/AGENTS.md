# @jitar/cli

Extends the root [`AGENTS.md`](../../AGENTS.md). The command-line interface of the `jitar` executable: parses the arguments and runs one command (`help`, `about`, `version`, `init`, `build`, `start`), which delegates the real work to other packages. Private package; only `Cli` is exported.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the command routing, the argument parsing, the option validation or a command's collaborators: it holds the context, command model, flows, key patterns and design decisions.

## Dependencies

| Package | Used by |
| --- | --- |
| `@jitar/init` | `init` (`InitManager`) |
| `@jitar/build` | `build` (`BuildManager`) |
| `@jitar/configuration` | `build`, `start` (`LocalConfigurationManager` and the configuration types) |
| `@jitar/logging` | `build`, `start` (`LogLevelParser`); `start` (`Logger`, reports a failing stop) |
| `@jitar/runtime` | `start` (`ServerBuilder`) |
| `@jitar/http` | `start` (`HttpServerBuilder`, `HttpRemoteBuilder`, `HttpServer`, `HttpConfiguration`) |
| `@jitar/sourcing` | `start` (`LocalSourcingManager`) |

## Constraints

- **Commands**: each implements `Command` with `name`, `description` and `options` as readonly public properties (no getters) and a single `execute(args: ArgumentProcessor)`. Register a new command in the `CommandRunner` constructor: no dynamic imports or reflection.
- **Declarations are the contract**: `OptionValidator` checks the given options against `options` before `execute`, so declare an option before reading it. Every option takes a value (no boolean flags). Only keys starting with `--` are validated; positional ones like `[command]` of `help` are only shown in the help.
- **Defaults are documentation**: `defaultValue` is only printed by `help`; the collaborator (`--config`, `--log-level`) or the command (`--location`) applies the default.
- **Values are strings**: `getOptionalArgument(name)` returns `string | undefined`, the overload with a default returns `string`. No generic and no cast; a command parses a value itself (`--log-level` through `LogLevelParser`).
- **Runtime options in one place**: `build` and `start` spread `RuntimeOptions` into their `options` and load through `RuntimeSettingsLoader` (log level first, then environment, then configuration). Change these steps there, not in a command. `start` reads `--service` before it, and the service configuration after it, because that may use the environment.
- **Injected collaborators with real defaults**: `InitApp`, `BuildApp` and `StartServer` take their collaborators as constructor arguments defaulting to the real ones, so `CommandRunner` creates them without arguments and tests pass memory doubles. Whatever depends on the configuration is a method argument, not a constructor argument (`BuildManager.build`, `ServerBuilder.build`); keep it that way. `StartServer` creates the `LocalSourcingManager` itself, because it needs the runtime `target`. The configuration manager is typed `LocalConfigurationManager`, because `@jitar/configuration` does not export its `ConfigurationManager` base.
- **Version from the `jitar` package**: `packages/jitar/src/cli.ts` passes the version to `new Cli(version)`. This package reads no `package.json` and has no fallback version.
- **Aliases in a `Map`** (`definitions/CommandAliases.ts`), so an inherited object key like `constructor` never counts as an alias.
- **Transport-agnostic runtime**: `StartServer` builds the service URL as `http://<host>:<port>` from the `http` section (defaults `localhost:3000`) and passes it to `ServerBuilder`; `HttpServer` gets only the port and listens on all interfaces.
- **Shutdown**: `StartServer` handles both `SIGINT` and `SIGTERM` (without a `SIGTERM` listener Node.js skips tearDown scripts and worker deregistration). The handler runs outside the `try` of `jitar/src/cli.ts`, so a failing stop is logged with its own `Logger.fatal` and sets `process.exitCode = 1`; a second signal forces `process.exit(1)`.
- **Errors are not caught or wrapped** in this package; `jitar/src/cli.ts` logs them.

## Errors

| Error | Thrown when | Message |
| --- | --- | --- |
| `CommandNotFound` | `CommandRunner.run()` gets an unknown command name | ``Command '${name}' not found. Use 'jitar help' to list the commands`` |
| `UnknownOption` | an option the command does not declare (`OptionValidator`) | ``Unknown option '${key}' for command '${commandName}'. Use 'jitar help ${commandName}' to list its options`` |
| `MissingOptionValue` | a declared option without a value (`OptionValidator`) | ``Missing value for option '${key}'`` |
| `MissingArgument` | a missing required option (`OptionValidator`), or `getRequiredArgument()` with an absent key | ``Missing argument '${name}'`` |

## Testing

- Commands: `npm run test`, `npm run test-coverage` (coverage includes only `src/**/*.ts`), `npm run build`, `npm run clean`, `npm run lint`.
- Fixtures per test folder: `test/fixtures/` (`Cli`, `CommandRunner`, `ArgumentProcessor`), `test/commands/fixtures/` (commands and test doubles) and `test/utils/fixtures/` (reuses `MemoryConfigurationManager` of the command fixtures).
- Test doubles extend the real collaborators and record what they got: `MemoryInitManager`, `MemoryConfigurationManager` (fixed configurations by service file name), `MemoryBuildManager`, `MemoryServerBuilder`, `MemoryHttpServerBuilder` (creates a `MemoryHttpServer` that never listens, and fails to stop when the builder got a stop error). A `Logger` with a `MemoryWriter` (`loggers.fixture.ts`) keeps what a command logs; `console` is replaced with a `MemoryConsole`.
- `Cli` and `CommandRunner` are not injectable, so their specs run the commands without collaborators (`help`, `about`, `version`).
- `StartServer` specs snapshot the signal listeners (`SignalListeners`) before each test and restore them after, so the added listeners are called directly and never handle a real signal; they also restore `process.exitCode`. A second shutdown signal exits the process, so it is not tested.
