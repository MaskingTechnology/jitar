# @jitar/validation — Architecture

High-level architecture of the validation package. For conventions, error message formats and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Checks untyped data (`unknown`) against a declarative **validation scheme**.
- Returns a **result object** with all errors as human-readable strings; never throws.
- Used at the system's trust boundaries: configuration files and HTTP input.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        subgraph CONF["@jitar/configuration"]
            CM[ConfigurationManager]
            RCB["runtime/ConfigurationBuilder"]
            SCB["service/ConfigurationBuilder"]
            DEF["definitions/*Configuration<br/>(validationScheme)"]
        end
        subgraph HTTP["@jitar/http"]
            HS["HttpServer<br/>(worker register / report)"]
            HR["HttpRemote<br/>(gateway register response)"]
        end
    end

    subgraph VAL["@jitar/validation"]
        V[Validator]
        VS[[ValidationScheme]]
        VR[[ValidationResult]]
    end

    CM -- "creates + injects" --> RCB & SCB
    RCB & SCB --> V
    DEF -. "declares" .-> VS
    HS --> V
    HR --> V
    V -. "reads" .-> VS
    V -. "returns" .-> VR

    HTTP -. "bundled into" .-> CLIENT["jitar/client<br/>(browser)"]
```

- **No dependencies** — no workspace or third-party runtime dependencies.
- **Cross-runtime** — reachable from `jitar/client` through `HttpRemote`, so the code only uses APIs available in both Node.js and browsers (e.g. `URL`).
- **Consumers own the reaction** — the package only reports; consumers decide what an invalid result means:

| Consumer | Scheme source | On invalid result |
| --- | --- | --- |
| `configuration` runtime/service builders | `validationScheme` constant next to each configuration type | Throw `RuntimeConfigurationInvalid` / `ServiceConfigurationInvalid` with the joined errors |
| `http` `HttpServer` | Inline scheme per request handler | `400` response with the errors joined by `\n` |
| `http` `HttpRemote` | Inline scheme | Throw `InvalidWorkerId` (errors are discarded) |

## Structure

```mermaid
flowchart TB
    IDX["index.ts<br/>(public surface)"]
    V["Validator.ts<br/>(engine)"]
    subgraph types["types/"]
        VS["ValidationScheme.ts"]
        VR["ValidationResult.ts"]
    end

    IDX --> V
    IDX -. "export type" .-> VS & VR
    V -. "import type" .-> VS & VR
```

| File | Responsibility |
| --- | --- |
| `src/index.ts` | Exports `Validator` (class) and `ValidationScheme`, `ValidationResult` (types only) |
| `src/Validator.ts` | The only runtime code: stateless validation engine |
| `src/types/ValidationScheme.ts` | Scheme definition; field types are named exports, `ValidationScheme` is the default |
| `src/types/ValidationResult.ts` | `{ valid, errors }` result shape |

- **Types are erased** — only `Validator` exists at runtime; schemes are plain object literals.
- **Narrow public surface** — the field types (`FieldValidation`, `GroupValidation`, …) are not exported from the package root.

## Scheme model

```mermaid
classDiagram
    class ValidationScheme {
        <<Record~string, FieldValidation~>>
    }
    class FieldValidation {
        <<union>>
    }
    class BaseValidation {
        required?: boolean
    }
    class PrimitiveValidation {
        type: string | integer | real | boolean | url
    }
    class GroupValidation {
        type: group
        fields: Record~string, FieldValidation~
    }
    class ListValidation {
        type: list
        items: ListItemValidation
    }
    class ListItemValidation {
        type: PrimitiveType
    }
    class EnumValidation {
        type: enum
        options: readonly unknown[]
    }
    class ValidationResult {
        valid: boolean
        errors: string[]
    }

    ValidationScheme o-- FieldValidation
    FieldValidation <|-- PrimitiveValidation
    FieldValidation <|-- GroupValidation
    FieldValidation <|-- ListValidation
    FieldValidation <|-- EnumValidation
    BaseValidation <|-- PrimitiveValidation
    BaseValidation <|-- GroupValidation
    BaseValidation <|-- ListValidation
    BaseValidation <|-- EnumValidation
    GroupValidation o-- FieldValidation : fields (recursive)
    ListValidation *-- ListItemValidation
```

- **Discriminated union** on `type` — the `switch` in `Validator` narrows the scheme per case.
- **Recursion only through groups** — `GroupValidation.fields` is itself a scheme; lists hold primitives only.
- **No `required` on list items** — `ListItemValidation` deliberately omits `BaseValidation`; items are always required.
- **Readonly everywhere** — schemes are declarations; `readonly unknown[]` lets consumers pass `as const` arrays as enum options.

## Validation flow

```mermaid
flowchart TD
    A["validate(data, scheme)"] --> B{plain object?}
    B -- no --> R0["{ valid: false,<br/>errors: ['Data is not an object'] }"]
    B -- yes --> D["#validateData('', data, scheme, errors)"]
    D --> K["#validateKeys<br/>data keys not in scheme → Unknown field"]
    D --> VV["#validateValues<br/>for each scheme key"]
    VV --> VAL["#validateValue(key, value, field)"]
    VAL --> U{value === undefined?}
    U -- yes --> REQ{required?}
    REQ -- yes --> E1["Field is required"]
    REQ -- no --> SKIP[skip]
    U -- no --> SW{"switch (field.type)"}
    SW --> P["string / integer / real /<br/>boolean / url / enum checks"]
    SW --> G["#validateGroup"]
    SW --> L["#validateList"]
    G -- "is object" --> D
    L -- "each item as<br/>{ ...items, required: true }" --> VAL
    D --> RES["{ valid: errors.length === 0, errors }"]
```

- **Two passes per object** — first unknown keys (data → scheme), then values (scheme → data).
- **Recursive descent** — groups re-enter `#validateData`; lists re-enter `#validateValue` per item.
- **Missing = `undefined` only** — `null` is a value and fails the type check.

## Key patterns

### Error accumulator

```mermaid
sequenceDiagram
    participant C as Consumer
    participant V as Validator
    participant E as errors: string[]

    C->>V: validate(data, scheme)
    V->>E: create []
    loop every field (recursive)
        V->>E: push(message) on failure
    end
    V-->>C: { valid: errors.length === 0, errors }
```

- One mutable `errors` array is created per call and passed down through every private method.
- Methods return `void`; failures are appended, not returned or thrown.
- **Collect all, don't stop** — a single call reports every problem in the data.
- Exception: a non-object root short-circuits with a single error.

### Key composition

```mermaid
flowchart LR
    R["'' (root)"] -- "#composeKey" --> G["server"]
    G -- "#composeKey" --> F["server.port"]
    G -- "#composeKey" --> L["server.hosts"]
    L -- "#composeKey(index)" --> I["server.hosts.1"]
```

- The absolute key is threaded through recursion; the root is the empty string.
- List indices are treated as keys, giving `list.<index>` paths.
- Messages use the absolute key, so errors point to the exact location in nested data.

### Stateless engine

- `Validator` has no fields and no constructor arguments; all state lives in the call.
- Consumers create one instance and reuse it (`HttpServer`/`HttpRemote` field, `ConfigurationManager` injects a shared instance into both builders).
- Injection via the `Validator` type (`import type`) keeps the builders testable.

### Private method decomposition

- Single public method: `validate`. Everything else is `#private`, named `#validate<Type>` / `#is<Condition>` / `#composeKey`.
- One method per scheme type; the `switch` in `#validateValue` is the only dispatch point.
- Type guards (`#isObject`) narrow `unknown` to `Record<string, unknown>` for recursion.

## Design decisions

- **Result, not exceptions** — validation never throws; consumers map the result to their own error or response.
- **Errors as strings** — messages are user-facing (CLI output, HTTP `400` bodies); formats are stable and asserted exactly in tests.
- **Always strict** — unknown fields are always rejected, including in nested groups; there is no lenient mode.
- **Declarative schemes as data** — plain, `readonly` object literals; composable by referencing one scheme as a group's `fields` (see `ServiceConfiguration`).
- **Primitive list items only** — lists of groups or enums are not supported, keeping recursion limited to groups.
- **List items are always required** — an `undefined` item or array hole is reported as `Field '<list>.<index>' is required`.
- **`url` means absolute http(s)** — parsed with `URL.canParse`, then restricted to `http:`/`https:`.
- **No dependencies, browser-safe** — the package is part of the client bundle.

## Testing

```mermaid
flowchart LR
    S["validationSchemes.fixture<br/>VALIDATION_SCHEMES"] --> T[Validator.spec.ts]
    D["data.fixture<br/>DATA.&lt;TYPE&gt;.&lt;CASE&gt;"] --> T
    M["values.fixture<br/>VALUES.MESSAGES"] --> T
    T --> V["new Validator()<br/>(shared instance)"]
```

- One spec file, grouped per value type (`'String values'`, `'Group values'`, …).
- Rejections assert the full error list with `toEqual`, so extra errors fail the test.
- Acceptances assert only `valid`; the empty error list is checked once.
