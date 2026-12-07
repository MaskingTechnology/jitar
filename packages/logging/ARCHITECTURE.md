# @jitar/logging — Architecture

High-level architecture of the logging package. For conventions and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Provides a single, dependency-free `Logger` used by all Jitar runtime packages.
- Filters messages by a numeric **log level** and formats them as `[ISO-8601][LEVEL] message`.
- Turns any value (primitives, objects, arrays, errors, cycles) into a readable string, without ever throwing.
- Parses user-supplied level strings (e.g. CLI `--log-level`) into a `LogLevel`.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>BuildApp, StartServer"]
        JITAR["jitar<br/>cli.ts"]
        RT["@jitar/runtime<br/>ServerBuilder, ClientBuilder, Server"]
        BU["@jitar/build<br/>BuildManager, Builders"]
        SC["@jitar/scheduling<br/>ScheduleManager, ScheduledTask"]
    end

    subgraph LOG["@jitar/logging"]
        L[Logger]
        P[LogLevelParser]
        LL[LogLevels / LogLevel]
    end

    OUT[(console)]

    CLI --> P
    CLI --> LL
    JITAR --> L
    RT --> L & LL
    BU --> L & LL
    SC --> L
    L --> OUT
```

- **Leaf package** — no runtime or monorepo dependencies; everything else may depend on it.
- **Parse at the edge, log at the core** — the CLI parses the level string; builders (`ServerBuilder`, `ClientBuilder`, `BuildManager`) create the `Logger` and inject it into the components that need it.
- **Defaults per consumer** — `Logger` defaults to `INFO`; `ClientBuilder` defaults to `WARN` to keep browser consoles quiet.

## Structure

```mermaid
flowchart TB
    subgraph Public["Public API (index.ts)"]
        L[Logger]
        MW[MemoryWriter]
        P[LogLevelParser]
        LL[LogLevels / LogLevel]
    end

    subgraph Internal["Internal"]
        W["interfaces/Writer"]
        E["errors/InvalidLogLevel"]
    end

    L --> LL
    L -.->|import type| W
    MW -.->|implements| W
    P --> LL
    P --> E
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/index.ts` | Barrel; defines the public surface |
| Core | `src/Logger.ts` | Level filtering, message formatting, writing |
| Core | `src/MemoryWriter.ts` | In-memory `Writer` for tests in this and other packages |
| Definitions | `src/definitions/` | `LogLevels` const object + derived `LogLevel` type |
| Utils | `src/utils/` | `LogLevelParser` (string → `LogLevel`) |
| Interfaces | `src/interfaces/` | `Writer` output seam (internal) |
| Errors | `src/errors/` | `InvalidLogLevel` (internal) |

- **One file per component**, default export per file; the barrel re-exports by name.
- **Minimal public surface** — `Writer` and `InvalidLogLevel` are not exported. Consumers that need a test writer use the exported `MemoryWriter`.
- Tests mirror `src/` under `test/`.

## Domain model

```mermaid
classDiagram
    class LogLevels {
        <<const>>
        DEBUG = 0
        INFO = 1
        WARN = 2
        ERROR = 3
        FATAL = 4
    }
    class Logger {
        -logLevel: LogLevel
        -writer: Writer
        +debug(...message)
        +info(...message)
        +warn(...message)
        +error(...message)
        +fatal(...message)
    }
    class Writer {
        <<interface>>
        +debug(message)
        +info(message)
        +warn(message)
        +error(message)
    }
    class LogLevelParser {
        +parse(logLevel: string) LogLevel
    }
    class InvalidLogLevel {
        <<Error>>
    }

    Logger --> LogLevels
    Logger o-- Writer
    LogLevelParser --> LogLevels
    LogLevelParser ..> InvalidLogLevel : throws
    Writer <|.. console : structural
```

- **`LogLevel`** is derived from the const object (`typeof LogLevels[keyof typeof LogLevels]`), so values and type never drift apart.
- **`Logger`** is immutable after construction (`readonly #` fields).

## Pipelines

### Logging a message

```mermaid
sequenceDiagram
    participant C as Consumer
    participant L as Logger
    participant W as Writer (console)

    C->>L: warn(...values)
    alt logLevel > WARN
        L-->>C: return (filtered)
    else
        L->>L: #createMessage('WARN', values)
        Note over L: timestamp + #interpretValue per value, joined by ' '
        L->>W: warn("[2026-…Z][WARN] …")
    end
```

- Filtering happens **before** formatting, so suppressed messages cost nothing.
- `fatal()` is never filtered and writes through `writer.error()` (the `Writer` has no `fatal`).

### Level → writer method

```mermaid
flowchart LR
    D[debug] --> WD[writer.debug]
    I[info] --> WI[writer.info]
    WA[warn] --> WW[writer.warn]
    ER[error] --> WE[writer.error]
    F[fatal] --> WE
```

### Parsing a level

```mermaid
flowchart LR
    S["'warn' / 'WARN'"] --> U[toUpperCase] --> M{known level?}
    M -- yes --> V[LogLevels.WARN]
    M -- no --> X[throw InvalidLogLevel]
```

## Key patterns

### Value formatting

Two complementary paths: the logger's own recursion for top-level values, arrays and error chains; `JSON.stringify` with a replacer for plain objects.

```mermaid
flowchart TD
    V[value] --> T{typeof}
    T -- string --> S[as is]
    T -- function --> FN["'function'"]
    T -- "number / boolean / bigint<br/>undefined / symbol" --> STR["String(value)"]
    T -- object --> N{null?}
    N -- yes --> NULL["'null'"]
    N -- no --> C{in ancestors?}
    C -- yes --> CIRC["'[Circular]'"]
    C -- no --> A{Array?}
    A -- yes --> ARR["[ items, indented ]<br/>(recurse)"]
    A -- no --> E{Error?}
    E -- yes --> ERR["Name: message<br/>=> cause (recurse)"]
    E -- no --> J["JSON.stringify + replacer"]
```

- **Indentation** — each nesting level adds two spaces; arrays and error causes are written over multiple lines.
- **Errors** — `Name: message` (name only when the message is empty), no stack; causes are chained with `=>`.
- **Replacer conversions** — nested `Error` → message, `Map` → object, `Set` → array, `bigint` → string.

### Cycle detection

```mermaid
flowchart LR
    R["root {a}"] --> A["a {b}"] --> B["b {ref → root}"]
    B -. ancestor .-> R
    B --> OUT["'[Circular]'"]
```

- Both paths track the **ancestor chain**, not a "seen" set: only real cycles become `[Circular]`; shared (non-cyclic) references are written in full.
- The replacer starts from the enclosing ancestors of the logger's own recursion, so an object inside an array or error cause that refers back to it becomes `[Circular]`.
- The replacer is a `function` expression because `JSON.stringify` passes the parent object as `this`; its own ancestors are popped until the top equals `this`.
- Converted values (e.g. a `Map` turned into an object) are pushed too, since they become the `this` of their children.

### Writer seam

```mermaid
flowchart LR
    subgraph Production
        L1["new Logger(level)"] --> CON[console]
    end
    subgraph Tests
        L2["new Logger(level, writer)"] --> MW["MemoryWriter<br/>messages, lastMessage, lastMethod"]
    end
```

- `Writer` is a constructor-injected dependency defaulting to `console`, which satisfies it structurally.
- Internal for now: it exists to capture output in tests, not as a plugin point for custom sinks.
- `MemoryWriter` is the one exported implementation: it records every message plus the last method, and `clear()` resets it. `@jitar/build` and `@jitar/runtime` use it in their test fixtures.
- Test fixtures: a shared `MemoryWriter`, one `LOGGERS` entry per level, and `INPUT` / `OUTPUT` pairs with anchored regexes for formatted lines.

### Error handling

- One error class, `InvalidLogLevel`, extending `Error` directly with message `Invalid log level '<value>'`.
- Not exported, but surfaces to users as the message of a rejected CLI `--log-level`.
- Formatting never throws: cycles and `bigint` (which `JSON.stringify` rejects) are handled explicitly; any other failure (a `Map` key that cannot become a property key, a throwing getter or `toJSON`) makes that value `[Unformattable]`.

## Design decisions

- **Numeric levels** — enables a single `>` comparison for filtering.
- **No dependencies** — keeps the package usable in every runtime (server, browser client, build, CLI).
- **Stateless output** — the logger buffers nothing; every call writes synchronously.
- **`fatal` always logs** — fatal messages can never be filtered out.
- **`undefined` over `null`** — per `CODING_STANDARDS.md`; `null` only appears as a formatted value.
- **`#private` members** — all state and helpers use `#` syntax; private methods are ordered by call order.
