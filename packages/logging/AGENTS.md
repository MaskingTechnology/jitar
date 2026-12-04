# @jitar/logging

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the logging package.

## Purpose

This package provides a lightweight, extensible logging library for the [Jitar](https://jitar.dev) runtime. It offers:

- **Level-based filtering**: Log levels (DEBUG, INFO, WARN, ERROR, FATAL) with numeric comparison for filtering.
- **Message formatting**: Automatic timestamp injection (`[ISO-8601][LEVEL]`) and value interpretation (strings, numbers, booleans, objects, arrays, functions, `undefined`, `null`, `Error` objects). Formatting never throws: circular references are written as `[Circular]` and `bigint` values as strings.
- **Writer seam**: An internal `Writer` interface that decouples log output from the logger. In production the writer is always `console`; tests pass a memory writer to capture the output.

## Exports

| Exported Symbol | Type | Description |
| --- | --- | --- |
| `LogLevels` | const object | Log level constants (`DEBUG: 0` through `FATAL: 4`) |
| `LogLevel` | type | Numeric log level type derived from `LogLevels` |
| `Logger` | class | Main logging class with level filtering and message formatting |
| `LogLevelParser` | class | Parses a string (case-insensitive) into a `LogLevel` |

Not exported: `InvalidLogLevel` (internal error; it still reaches users of `@jitar/cli` as the message of a rejected `--log-level`) and `Writer` (internal test seam).

## Dependencies

This package has no dependencies.

## Package structure

```
src/
├── index.ts                     ← Public API exports
├── Logger.ts                    ← Core logging class
├── definitions/
│   └── LogLevels.ts             ← LogLevels const + LogLevel type
├── errors/
│   └── InvalidLogLevel.ts       ← Custom error for invalid log level strings
├── interfaces/
│   └── Writer.ts                ← Writer interface (internal)
└── utils/
    └── LogLevelParser.ts        ← String-to-LogLevel parser
```

## Architecture

### Overview

| File | Responsibility |
|---|---|
| `src/index.ts` | Re-exports `LogLevel`, `LogLevels`, `Logger` and `LogLevelParser`. |
| `src/Logger.ts` | Main class. Accepts a `LogLevel` (default: `INFO`) and a `Writer` (default: `console`). Formats messages with `[timestamp][LEVEL]` prefix. |
| `src/definitions/LogLevels.ts` | Defines `LogLevels` as a `const` object (`DEBUG: 0` through `FATAL: 4`) and derives the `LogLevel` type from it. |
| `src/errors/InvalidLogLevel.ts` | Custom `Error` subclass thrown when `LogLevelParser.parse` receives an unrecognized level string. |
| `src/interfaces/Writer.ts` | Internal interface defining `debug`, `info`, `warn`, `error` methods (not exported). |
| `src/utils/LogLevelParser.ts` | Parses a string (case-insensitive) into a `LogLevel`. Throws `InvalidLogLevel` for unrecognized values. |

### Decisions

- **Numeric log levels**: Levels are numbers (`0`–`4`) rather than strings, enabling simple `>` comparison for filtering.
- **`fatal` maps to `error` writer**: The `Logger.fatal()` method calls `writer.error()` because there is no `writer.fatal()`. This ensures fatal messages are always visible.
- **No `null` values**: The codebase uses `undefined` exclusively (per CODING_STANDARDS.md). `null` is handled as a special case in message formatting.
- **Private fields via `#`**: All private state and methods use the JavaScript `#` syntax (CODING_STANDARDS.md).
- **Default writer is `console`**: When no writer is provided, the logger falls back to the global `console` object, which satisfies the `Writer` interface.
- **Value formatting**: Top-level values, arrays and error causes are formatted by the logger's own recursion; errors are written as `Name: message` (or the name only when the message is empty), without stack. Other objects are written as JSON through a replacer that converts nested `Error` to its message, `Map` to an object, `Set` to an array and `bigint` to a string. Both paths track the ancestor chain, so only real cycles become `[Circular]`; shared references are written in full.

## Coding Conventions

Follow the monorepo-wide [CODING_STANDARDS.md](../../CODING_STANDARDS.md). Additional package-specific notes:

- **1 file per logical component**: Each class, interface, or error gets its own file.
- **Do not export types unless shared**: `LogLevel` and `LogLevels` are exported because other packages use them (`@jitar/cli`, `@jitar/runtime` and `@jitar/build`). `Writer` is not exported: it is an internal test seam. Test doubles in other packages (`build`, `runtime`) match it structurally without importing it.
- **Private methods use `#`**: E.g., `#createMessage`, `#interpretValue`, `#interpretObject`, `#indent`.
- **Imports order**: As in `CODING_STANDARDS.md`: external, core and runtime dependencies first, types last with `import type` (e.g., the `Writer` interface in `Logger.ts`).
- **Brace style**: Allman style with `allowSingleLine: true` per the eslint config.
- **String literals**: Single quotes for string literals; backticks for template literals with interpolations.

## Testing

Tests live under `test/` mirroring the `src/` structure:

```
test/
├── Logger.spec.ts               ← Comprehensive Logger tests (level filtering, message formatting)
├── utils/
│   └── LogLevelParser.spec.ts   ← LogLevelParser unit tests
└── fixtures/
    ├── index.ts                 ← Barrel export for fixtures
    ├── loggers.fixture.ts       ← Pre-configured Logger instances per level
    ├── values.fixture.ts        ← Input/expected output fixtures for message formatting
    └── writer.fixture.ts        ← MemoryWriter mock implementing Writer
```

### Fixture Patterns

- **`MemoryWriter`** (`test/fixtures/writer.fixture.ts`): A test double implementing `Writer` that collects messages in an array. Exposes `messages`, `lastMessage`, `lastMethod` (the writer method that was called), and `clear()` for test isolation.
- **`LOGGERS`** (`test/fixtures/loggers.fixture.ts`): Pre-configured `Logger` instances, one per log level plus one with the default level, all wired to the `MemoryWriter`.
- **`INPUT` / `OUTPUT`** (`test/fixtures/values.fixture.ts`): Input values and the anchored regex patterns (`^[ISO timestamp][LEVEL] message$`) of their expected log lines.

## Build & Development

Always run `npm run lint` after making changes. A full `npm run build:all` must pass before merging.

## Extending the Logger

To add a new log level:

1. Add the level to `LogLevels` in `src/definitions/LogLevels.ts` with the next numeric value.
2. Add a corresponding method to `Logger.ts` that checks against the new level and calls the appropriate `writer` method.
3. Add the level string case to `LogLevelParser.parse()`.
4. Update test fixtures in `test/fixtures/loggers.fixture.ts` and add corresponding tests.

To capture the output in a test, pass an object with `debug`, `info`, `warn` and `error` methods as the second argument of the `Logger` constructor (see `MemoryWriter`).

## Commands

| Command | Description |
| --- | --- |
| `npm run build` | Compile to `dist/` (`tsc -p tsconfig.json`) |
| `npm run clean` | Remove `dist/` (`shx rm -rf dist`) |
| `npm run lint` | ESLint check |
| `npm run test` | Run all tests (`vitest run`) |
| `npm run test-coverage` | Run with v8 coverage (`vitest run --coverage`) |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
