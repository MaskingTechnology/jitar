# @jitar/logging

Extends the root [`AGENTS.md`](../../AGENTS.md). A dependency-free `Logger` with level filtering and value formatting, used by every Jitar runtime package.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing value formatting, the public exports or the log levels: it holds the consumers, the formatting and cycle-detection rules, and the design decisions.

## Invariants

- **Formatting never throws.** Every value yields a string: cycles become `[Circular]`, `bigint` becomes a string, and a value that still fails to format becomes `[Unformattable]`. Cycle detection tracks the ancestor chain, so shared non-cyclic references are written in full.
- **Minimal public surface.** `index.ts` exports only `Logger`, `MemoryWriter`, `LogLevelParser`, `LogLevels` and `LogLevel`; `@jitar/cli`, `@jitar/runtime` and `@jitar/build` import the level types. `MemoryWriter` is the shared test writer: `build` and `runtime` use it instead of writing their own. `Writer` stays internal.
- **`InvalidLogLevel` is user-facing** though internal: its message is what a rejected CLI `--log-level` shows.
- **`fatal` is never filtered** and writes through `writer.error()`; `Writer` has no `fatal`.

## Adding a log level

1. Add it to `LogLevels` in `src/definitions/LogLevels.ts` with the next numeric value.
2. Add a `Logger` method that returns early when `#logLevel` is above the new level and writes through an existing `Writer` method.
3. Add the case to `LogLevelParser.parse()`.
4. Add a `LOGGERS` entry in `test/fixtures/loggers.fixture.ts` and tests for its filtering and output.

## Testing

Loggers under test write to a shared `MemoryWriter` instance (`test/fixtures/writer.fixture.ts`), cleared in `beforeEach`. Assert on `lastMessage` and `lastMethod`; formatted lines match the anchored regexes in `values.fixture.ts`.
