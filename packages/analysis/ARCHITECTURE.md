
# @jitar/analysis — Architecture

High-level architecture of the analysis package. For conventions, the full model reference, the glossary and the known limitations, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Describes JavaScript modules as a **module outline**: imports, exports, declarations, class elements and parameters — as far as Jitar needs them.
- Offers two ways to get that outline:
  - **Parser** (static) — from source code.
  - **Reflector** (dynamic) — from loaded runtime objects (modules, classes, functions, instances).
- Both produce the same `ES*` model, which can be adjusted in place, cloned and turned back into code with `toString()`.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        BUILD["@jitar/build<br/>module reading, segment<br/>resolution, code generation"]
        SER["@jitar/serialization<br/>ClassSerializer,<br/>TypedArraySerializer"]
    end

    subgraph ANALYSIS["@jitar/analysis"]
        P[Parser]
        R[Reflector]
        M[("ES* model")]
    end

    BUILD -- "parse(code)" --> P
    BUILD -- "reads, rewrites, toString()" --> M
    SER -- "fromClass, createInstance, isClassObject" --> R
    P --> M
    R --> M
```

- **@jitar/build** — parses every application module, locates and rewrites imports/exports on cloned models, and generates code from them.
- **@jitar/serialization** — reflects on class instances to find constructor parameters and fields, and creates instances when deserializing.
- **No dependencies** — neither monorepo nor external; the package is self-contained.

## Layered structure

```mermaid
flowchart TB
    subgraph API["Public API (src/index.ts)"]
        IDX["Parser, Reflector,<br/>ES* models and types"]
    end

    subgraph Dynamic["dynamic/ — runtime reflection"]
        RF[Reflector]
        CM[ClassMerger]
    end

    subgraph Static["static/ — source parsing"]
        PA["Parser (facade)"]
        LX[Lexer]
        PC[ParserContext]
        PS["parsers/<br/>Statement, Variable, Binding,<br/>Function, Class, Import,<br/>Export, Specifier, Code"]
        TC["utils/TokenClassifier"]
        TM["models/<br/>Token, TokenList,<br/>CharList, ItemList"]
        DEF["definitions/<br/>Keywords, Operators, TokenTypes, ..."]
        ERR["errors/<br/>Expected*/Unexpected*"]
    end

    subgraph Model["model/ — module outline"]
        ES["ES* classes"]
        KD["definitions/<br/>VariableKinds, ImportKinds,<br/>ExportKinds, BindingKinds"]
    end

    IDX --> RF & PA & ES
    RF --> CM
    RF --> PA
    PA --> LX & PC
    PC --> PS & TC
    LX --> TM & DEF
    PS --> TM & DEF & ERR & ES
    RF --> ES
    CM --> ES
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Model | `src/model/` | `ES*` data classes, union types and kind definitions; no dependencies on other layers |
| Static | `src/static/` | Tokenize source code and parse it into the model |
| Dynamic | `src/dynamic/` | Reflect on runtime objects; uses the `Parser` for code obtained via `toString()` |
| API | `src/index.ts` | Re-exports `Parser`, `Reflector` and the full model only |

- **One-way dependencies**: `dynamic → static → model`. The model never depends on the analysis tools.
- **Narrow public surface**: lexer, parsers, tokens, definitions, `TokenClassifier`, `ClassMerger` and errors are reachable through the folder `index.ts` files only, not through the package entry point.
- **Tests mirror `src/`**: `test/{dynamic,model,static}` with fixtures next to the specs.

## Domain model

A module outline, not an AST: structure is modeled, code inside bodies and expressions is kept as opaque strings.

```mermaid
classDiagram
    class ESModule {
        statements: ESStatement[]
        imports / exports / declarations
        exported / getDeclaration(name)
        clone() / toString()
    }
    class ESStatement {
        <<abstract>>
        clone()
        toString(terminate)
    }
    class ESImport {
        specifiers
        from
    }
    class ESDynamicImport
    class ESExport {
        specifiers
        from
    }
    class ESVariable {
        kind
        binding: ESBindingPattern
        initializer
    }
    class ESFunction {
        identifier
        parameters
        body: ESBlock
        isAsync
    }
    class ESArrowFunction
    class ESGeneratorFunction
    class ESClass {
        identifier
        superClass
        elements: ESClassElement[]
    }
    class ESClassElement {
        <<abstract>>
        key
        isStatic
        isPrivate
    }
    class ESExpression {
        code
    }
    class ESBlock {
        code
    }

    ESModule *-- ESStatement
    ESStatement <|-- ESImport
    ESImport <|-- ESDynamicImport
    ESStatement <|-- ESExport
    ESStatement <|-- ESVariable
    ESStatement <|-- ESFunction
    ESFunction <|-- ESArrowFunction
    ESFunction <|-- ESGeneratorFunction
    ESStatement <|-- ESClass
    ESStatement <|-- ESExpression
    ESStatement <|-- ESBlock
    ESClass *-- ESClassElement
```

- **Statements** extend the abstract `ESStatement`; `ESModule` holds them and derives views (`imports`, `exports`, `declarations`, `exported`, …) with getters.
- **Declarations** (`ESDeclaration`) and **initializers** (`ESInitializer`) are union types, not base classes.
- **Bindings** are the discriminated union `ESBindingPattern` (`identifier`, `array`, `object`, `rest`), switched on `kind`.
- **Class elements** (`ESField`, `ESConstructor`, `ESMethod`, `ESGeneratorMethod`, `ESGetter`, `ESSetter`, `ESStaticBlock`) extend `ESClassElement`.
- **Opaque code**: `ESBlock` (bodies) and `ESExpression` (expressions, initializers) hold source text.
- The full hierarchy and the mapping to ECMAScript/ESTree names are in [`AGENTS.md`](./AGENTS.md#model-hierarchy).

## Pipelines

### Static analysis (`Parser`)

```mermaid
sequenceDiagram
    participant C as Caller
    participant P as Parser
    participant L as Lexer
    participant SP as StatementParser
    participant XP as Area parsers
    participant TL as TokenList

    C->>P: parse(code)
    P->>L: tokenize(code)
    L-->>P: TokenList (tokens + source)
    P->>SP: parseAll(tokenList)
    loop until end of tokens
        SP->>SP: parseNext (divider / arrow / async / keyword / expression)
        SP->>XP: parse after keyword (import, export, class, ...)
        XP->>TL: step, peek, expect, skipCollection
        XP->>TL: slice(first, last) for opaque code
        XP-->>SP: ES* statement
    end
    SP-->>P: ESStatement[]
    P-->>C: new ESModule(statements)
```

- **Lexer**: single pass over a `CharList`; skips whitespace and comments but marks tokens that follow a newline (needed for code without semicolons). Regexes and template substitutions are read in the lexer to avoid ambiguity.
- **Tokens carry positions** (`start`, `end` inclusive) and the `TokenList` keeps the source, so opaque code is sliced from the original text.
- **Focused entry points**: `parseStatement`, `parseImport`, `parseExport`, `parseVariable`, `parseFunction`, `parseClass` parse one statement and check its type (`UnexpectedParseResult` otherwise).

### Dynamic analysis (`Reflector`)

```mermaid
flowchart TD
    A["fromClass(clazz, inherit)"] --> B{"toString() starts<br/>with 'class'?"}
    B -- yes --> S["static: Parser.parseClass(code)"]
    B -- no --> D["dynamic: construct instance,<br/>read own fields + prototype descriptors,<br/>parse each member function"]
    S --> I{inherit?}
    D --> I
    I -- no --> R[ESClass]
    I -- yes --> PC{named parent class?}
    PC -- no --> R
    PC -- yes --> RP["fromClass(parent, true)"] --> M["ClassMerger.merge(model, parent)"] --> R
```

- `fromModule` maps each export entry to a class, function or variable model, **named after its export key**.
- `fromFunction` parses `function.toString()`; member functions are normalized to `function member(...)` before parsing, because member names can be keywords.
- `ClassMerger`: child elements override parent elements by `key`; without its own constructor a class inherits the parent's.
- Helpers for `@jitar/serialization`: `getClass`, `getParentClass`, `isClass`, `isClassObject`, `isFunction`, `isFunctionObject`, `createInstance`.

## Key patterns

### Facade + context-connected parsers

```mermaid
flowchart LR
    P["Parser<br/>(facade)"] --> CTX[ParserContext]
    CTX --> ST[StatementParser]
    CTX --> VA[VariableParser]
    CTX --> BI[BindingParser]
    CTX --> FU[FunctionParser]
    CTX --> CL[ClassParser]
    CTX --> IM[ImportParser]
    CTX --> EX[ExportParser]
    CTX --> SP[SpecifierParser]
    CTX --> CO[CodeParser]
    CTX --> TC[TokenClassifier]

    ST -. "context.*" .-> CTX
    BI -. "context.*" .-> CTX
    CL -. "context.*" .-> CTX
```

- **Why**: the grammar is recursive (a field initializer can be a class, a parameter default a function, …). Parsers don't reference each other directly; `ParserContext` creates them all and each parser receives the context.
- **Late binding**: parsers only access `context.<area>` while parsing, so creation order doesn't matter.
- **One parser per grammar area**; shared token predicates live in `TokenClassifier`, shared specifier/source parsing in `SpecifierParser`.
- **Keyword convention**: `StatementParser` reads the keyword away; each keyword parser starts right after it.

### Cursor-based token navigation

```mermaid
classDiagram
    class ItemList~T~ {
        position
        current / next / previous
        step() / stepBack()
        insert(...items)
        peek(read)
    }
    class CharList
    class TokenList {
        source
        currentHasValue() / nextHasValue()
        expect(value)
        slice(first, last)
        skipCollection(open, close)
        peekAfterCollection(open, close)
    }
    ItemList <|-- CharList
    ItemList <|-- TokenList
```

- **`peek(read)`** reads ahead and restores the position afterwards — also on errors — instead of counting `stepBack` steps.
- **Safe checks**: `currentHasValue` / `nextHasValue` work at the end of the list; `expect` throws `ExpectedToken` with a position.
- **Collections** (`()`, `[]`, `{}`) are skipped as a whole, including nesting, to find the end of opaque code.
- **Token insertion** is used for normalization (see below); inserted tokens survive a `peek`.

### Normalization of exports

```mermaid
flowchart LR
    A["export default 42"] --> A2["export { $_EXPORT_15_16 as default };<br/>const $_EXPORT_15_16 = 42;"]
    B["export default function () {}"] --> B2["export { $_EXPORT_x_y as default };<br/>function $_EXPORT_x_y() {}"]
    C["export const a = 1, b = 2"] --> C2["export { a, b };<br/>const a = 1; const b = 2;"]
```

- Exports are always modeled as **export lists** (`ESExport` with specifiers); declarations stay separate statements.
- Anonymous and value default exports get a **generated, position-based identifier** by inserting tokens into the `TokenList`.
- Multiple declarators become separate `ESVariable`s. The original export form is not preserved.

### Mutable, self-rendering models

- **Public fields** instead of `#private` + getters — a deliberate exception to `CODING_STANDARDS.md`, because callers (e.g. `@jitar/build`) rewrite `from` and `specifiers` in place.
- Every model has a deep **`clone()`** and a **`toString()`**; statements take `terminate` to control the trailing semicolon.
- **Computed views as getters** (`ESModule.exports`, `ESClass.fields`, `ESVariable.identifiers`), lookups as `get…` / `has…` / `is…`.

### Definitions as `as const` objects

- Token definitions (`static/definitions/`) and model kinds (`model/definitions/`) are plural `as const` objects with a singular derived type (`Keywords` / `Keyword`) and `is*` helpers next to them.
- Code compares against definition values (`Keywords.VAR`, `ImportKinds.NAMED`), never raw strings.
- Grouping arrays (e.g. `ROOT_KEYWORDS`, `CONTEXTUAL_KEYWORDS`) give meaning to subsets of a definition.

### Error handling

```mermaid
flowchart LR
    TL["TokenList.expect"] --> ET[ExpectedToken]
    SP["StatementParser"] --> UT[UnexpectedToken]
    SP --> UK[UnexpectedKeyword]
    SPP["SpecifierParser<br/>(as / from)"] --> EK[ExpectedKeyword]
    P["Parser.parse*"] --> UP[UnexpectedParseResult]
```

- One class per failure, extending `Error`, named `Expected*` / `Unexpected*`.
- Messages carry the token value and **source position**; `UnexpectedParseResult` names the expected result instead.
- No wrapping inside the package; callers (e.g. `@jitar/build`) add file context.

## Design decisions

- **Outline, not AST** — only module structure is modeled; bodies and expressions stay opaque. If deeper analysis is ever needed, replace the parser with an existing one and keep this model as a projection.
- **Slice, don't regenerate, opaque code** — keeps exact semantics, formatting and comments; only structure is regenerated. Guarded by round-trip tests (`ROUND_TRIPS` fixtures: reparse must be stable and the output must compile).
- **Same model for parsing and reflection** — consumers treat both results uniformly; the `Reflector` reuses the `Parser` wherever code is available via `toString()`.
- **Structure before names** — variants are explicit types/kinds (binding union, specifier kinds, separate rest binding) so the compiler flags missing cases.
- **Hand-written lexer/parser** — keeps the package dependency-free and tailored to what Jitar needs; known gaps (computed names, array holes, code inside bodies) are documented in [`AGENTS.md`](./AGENTS.md#known-limitations-parser).
- **Reflection of function-based classes executes the constructor** — fields only exist on instances; callers must only reflect trusted classes.
- **Full model exported, internals hidden** — the model is part of every result; lexer and parser internals can change freely.
