
# @jitar/serialization — Architecture

High-level architecture of the serialization package. For conventions, commands and the full list of errors and types, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Converts runtime values (primitives, objects, class instances, errors, collections, dates, binary data, ...) into a **JSON-safe, self-describing** representation, and back.
- Enables **end-to-end transport** of rich values between Jitar runtimes (workers, gateways, clients) for requests with the `serialized` data encoding.
- Treats deserialization input as **untrusted**: every type is reconstructed from allow-lists, never from globals.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        SB_RT["@jitar/runtime<br/>ServerBuilder / ClientBuilder"]
        ECR["@jitar/runtime<br/>ExecutionClassResolver"]
        LW["@jitar/services<br/>LocalWorker"]
    end

    subgraph SER["@jitar/serialization"]
        BLD[SerializerBuilder]
        S[Serializer]
        CR[["ClassResolver<br/>(interface)"]]
    end

    subgraph Dependencies
        AN["@jitar/analysis<br/>Reflector, ES* models"]
        ER["@jitar/errors<br/>BadRequest, NotImplemented"]
    end

    SB_RT --> BLD
    ECR -. implements .-> CR
    LW --> S
    BLD --> S
    SER --> AN & ER
```

- **`SerializerBuilder`** — static factory that assembles a `Serializer` with all built-in serializers; class support is enabled by passing a `ClassResolver`.
- **`Serializer`** — the only runtime object consumers hold; `LocalWorker` uses it to (de)serialize request arguments and response results.
- **`ClassResolver`** — implemented by the runtime (`ExecutionClassResolver`), mapping application classes to string keys and back.
- Everything else (value serializers, context, errors, types) is **internal**; applications cannot register their own serializers.

## Layered structure

```mermaid
flowchart TB
    subgraph Public["Public API (src/index.ts)"]
        BLD[SerializerBuilder]
        S[Serializer]
        CR[[ClassResolver]]
    end

    subgraph Core["Core"]
        VS["ValueSerializer<br/>(abstract)"]
        CTX[SerializationContext]
    end

    subgraph Serializers["serializers/ — one per value type"]
        PS[Primitive]
        OS[Object]
        CS[Class]
        ES[Error]
        OTH["RegExp, BigInt, Url, Date,<br/>Temporal, Set, Map, Array,<br/>TypedArray, Buffer"]
    end

    subgraph Shared["Shared"]
        TY["types/<br/>Serialized, serialized/*"]
        UT["utils/<br/>Base64Converter"]
        ERR["errors/, serializers/errors/"]
    end

    BLD --> S
    BLD --> Serializers
    S --> VS
    S --> CTX
    Serializers -- extend --> VS
    VS -- parent --> S
    CS --> CR
    ES -- direct --> CS
    Serializers -.-> Shared
    S -.-> ERR
```

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Public API | `src/index.ts` | Exports `Serializer`, `SerializerBuilder` and the `ClassResolver` type |
| Core | `src/*.ts` | Dispatching, recursion contract, cycle/depth tracking |
| Serializers | `src/serializers/` | One `ValueSerializer` subclass per value type |
| Types | `src/types/`, `src/types/serialized/` | `Serialized` base shape and one wire type per serializer |
| Utils | `src/utils/` | Strict base64 validation and encoding (`Base64Converter`) |
| Errors | `src/errors/`, `src/serializers/errors/` | One class per failure, co-located with the code that throws it |

- **Two-way coupling, type-only**: `Serializer` holds `ValueSerializer`s and each `ValueSerializer` holds its parent `Serializer`; the cycle is broken with `import type`.
- **Flat feature folder**: all serializers live side by side; tests mirror them in `test/serializers/` with fixtures in `test/serializers/fixtures/`.

## Core model

```mermaid
classDiagram
    class Serializer {
        -serializers: ValueSerializer[]
        -maximumDepth = 256
        addSerializer(serializer)
        serialize(value, context?) Promise
        deserialize(value, context?) Promise
    }
    class ValueSerializer {
        <<abstract>>
        parent: Serializer
        canSerialize(value) boolean
        canDeserialize(value) boolean
        serialize(value, context) Promise
        deserialize(value, context) Promise
        serializeOther(value, context) Promise
        deserializeOther(value, context) Promise
    }
    class SerializationContext {
        depth
        contains(value) boolean
        enter(value) SerializationContext
    }
    class ClassSerializer {
        -classResolver: ClassResolver
        -classChecks: WeakMap
        -classModels: WeakMap
    }
    class ErrorSerializer {
        -classSerializer?: ClassSerializer
    }
    class ClassResolver {
        <<interface>>
        resolveKey(clazz) string
        resolveClass(key) Function
    }

    Serializer o-- ValueSerializer
    ValueSerializer --> Serializer : parent
    Serializer ..> SerializationContext
    ValueSerializer <|-- ClassSerializer
    ValueSerializer <|-- ErrorSerializer
    ValueSerializer <|-- PrimitiveSerializer
    ValueSerializer <|-- ObjectSerializer
    ClassSerializer --> ClassResolver
    ErrorSerializer --> ClassSerializer
```

- **`Serializer`** — dispatcher; holds no per-call state, so one instance is shared by concurrent calls.
- **`ValueSerializer`** — the serializer contract: a type check per direction plus an async conversion per direction; recursion goes back through the parent.
- **`SerializationContext`** — immutable linked list of the objects on the current path; carries the depth.

## Pipelines

### Dispatch and recursion

```mermaid
sequenceDiagram
    participant C as Caller (LocalWorker)
    participant S as Serializer
    participant CTX as SerializationContext
    participant MS as MapSerializer
    participant PS as PrimitiveSerializer

    C->>S: serialize(map)
    S->>S: find first canSerialize(map)
    S->>CTX: contains(map)? depth >= max?
    CTX-->>S: enter(map) → child context
    S->>MS: serialize(map, child)
    loop each entry (sequential)
        MS->>S: serializeOther(key, child)
        S->>PS: serialize(key)
        PS-->>MS: key
        MS->>S: serializeOther(value, child)
        S-->>MS: serialized value
    end
    MS-->>C: { serialized, name: 'Map', entries }
```

- **First match wins**: `Serializer` tries its serializers in order and uses the first whose `canSerialize` / `canDeserialize` returns `true`; none → `NoSerializerFound` / `NoDeserializerFound`.
- **Recursion through the root**: nested values go through `serializeOther` / `deserializeOther`, so they are dispatched (and checked for cycles/depth) like a top-level value.
- **Only objects are tracked**: primitives skip the cycle/depth check.

### Cycle and depth protection

```mermaid
flowchart TD
    V[value] --> O{object?}
    O -- no --> P[use current context]
    O -- yes --> C{on current path?}
    C -- yes --> E1[throw CyclicReferenceFound]
    C -- no --> D{"depth >= maximum?"}
    D -- yes --> E2["serialize: MaximumDepthExceeded (500)<br/>deserialize: MaximumInputDepthExceeded (400)"]
    D -- no --> N["context.enter(value)"]
```

- **Path, not visited-set**: a shared reference that is not a cycle is allowed (and copied); siblings never see each other's objects.
- **Context is a parameter**: it travels with the call instead of living on the shared `Serializer` instance.
- **Depth limit** protects against stack exhaustion by deeply nested (untrusted) input.

## Key patterns

### Chain of responsibility with ordered registration

```mermaid
flowchart LR
    IN[value] --> BUF[Buffer] --> TA[TypedArray] --> ARR[Array] --> MAP[Map] --> SET[Set] --> TMP[Temporal] --> DT[Date] --> URL[Url] --> BI[BigInt] --> RE[RegExp] --> ERR[Error] --> CLS["Class<br/>(optional)"] --> OBJ[Object] --> PRI[Primitive]
```

- `addSerializer` **prepends** (`unshift`), so the last added serializer is tried first.
- `SerializerBuilder` registers the most generic first (`Primitive`, `Object`) and the most specific last.
- **Overlap rule**: register a serializer *after* every serializer that also accepts its values — `Error` after `Class` (an error is a class instance), `Buffer` after `TypedArray` (a `Buffer` is a `Uint8Array`).

### Self-describing wire format

```mermaid
classDiagram
    class Serialized {
        serialized: true
        name: string
    }
    Serialized <|-- SerializedObject : entries
    Serialized <|-- SerializedClass : key, args, fields
    Serialized <|-- SerializedError : type, message, cause, errors?, instance?
    Serialized <|-- SerializedMap : entries.keys, entries.values
    Serialized <|-- SerializedTypedArray : type, base64
    Serialized <|-- SerializedTemporal : type, value
    Serialized <|-- Others : Date, Set, Url, BigInt, RegExp, Buffer
```

- Every non-primitive output is marked `{ serialized: true, name }`; `canDeserialize` checks the marker, the name and the shape of the payload.
- **Plain objects are always wrapped**, so application data that *looks* serialized can't be mistaken for a serialized value.
- **Raw plain objects** (no own `serialized` key) are also accepted on deserialization, because server middleware adds values outside the worker that serializes them.
- One wire type per serializer in `types/serialized/`.

### Allow-lists for untrusted input

```mermaid
flowchart LR
    I["input type / key"] --> A{in allow-list?}
    A -- "ErrorSerializer: BUILT_IN_ERRORS" --> OK[construct]
    A -- "TypedArraySerializer: TYPED_ARRAYS" --> OK
    A -- "TemporalSerializer: TEMPORAL_TYPES" --> OK
    A -- "ClassSerializer: ClassResolver" --> OK
    A -- no --> X["canDeserialize = false<br/>or Invalid*/ClassNotFound"]
```

- A `type` or `key` from the input is **never looked up on `globalThis`**.
- **Class fields are an allow-list from the class model**: only public, readable and writable members that are not constructor parameters are written (prevents mass assignment; ignores unknown fields across class versions).
- **`__proto__` is data**: `ObjectSerializer` writes keys with `Object.defineProperty`, never by assignment.
- **Base64 is validated strictly** in one place (`Base64Converter`), because `atob` / `Buffer.from` silently accept malformed input.

### Class reflection (`ClassSerializer`)

```mermaid
sequenceDiagram
    participant CS as ClassSerializer
    participant R as ClassResolver
    participant RF as Reflector (@jitar/analysis)

    Note over CS: serialize(instance)
    CS->>RF: fromClass(clazz) (cached in WeakMap)
    CS->>R: resolveKey(clazz)
    CS->>CS: args ← readable constructor parameters
    CS->>CS: fields ← serializable members
    Note over CS: deserialize({ key, args, fields })
    CS->>R: resolveClass(key)
    CS->>RF: createInstance(clazz, args) (rest params spread)
    CS->>CS: assign allowed fields
```

- The class **source is parsed** (via `Reflector`) to learn constructor parameter names and member access.
- Constructor arguments are matched by **parameter name** to readable members; unreadable or destructured parameters become `undefined`.
- Models and class checks are **cached per serializer instance** in `WeakMap`s.

### Composed serializers (`ErrorSerializer` → `ClassSerializer`)

- `ErrorSerializer` handles every `Error`; for custom errors it calls the `ClassSerializer` **directly** (injected via the constructor), because going through the parent would select itself again.
- It owns the native properties (`message`, `cause`) and restores them after construction; `stack` is **never** sent.
- `type` holds the nearest built-in ancestor, so the error degrades gracefully when no class serializer is available.

### Runtime-portable types

| Serializer | Type missing on serialize | Type missing on deserialize |
| --- | --- | --- |
| `BufferSerializer` | not matched | decodes to `Uint8Array` |
| `TemporalSerializer` | not matched | throws `TemporalNotSupported` (501) |
| `ClassSerializer` | not registered without `ClassResolver` | not registered without `ClassResolver` |

- `BufferSerializer` and `TemporalSerializer` are **always registered**, so a value from a Node.js worker can still be read in a browser.

### Error handling

```mermaid
flowchart LR
    IN["Caused by input<br/>(deserialization)"] --> BR["extends BadRequest (400)"]
    UN["Valid input, unsupported here"] --> NI["extends NotImplemented (501)"]
    SV["Caused by server values<br/>or programming errors"] --> E["extends Error (500)"]
```

- One error class per failure; the **base class decides the status code** (via `ErrorConverter` in `@jitar/execution`), so callers don't catch specific errors.
- Errors with two possible causes are **split per direction** (`ClassNotFound` / `ClassNotResolvable`, `MaximumInputDepthExceeded` / `MaximumDepthExceeded`).
- Package-level errors live in `src/errors/`; serializer-specific errors in `src/serializers/errors/`.

## Design decisions

- **Async all the way, sequential recursion** — every (de)serialize method is `async`; nested values are awaited one after another (`for...of` + `await`), never `Promise.all`, to keep side-effect order (constructor calls) predictable and avoid a promise per value.
- **Stateless, shared serializer** — per-call state lives in `SerializationContext`; only caches (`WeakMap`) live on instances.
- **Closed set of serializers** — built-ins are internal and assembled by `SerializerBuilder`; extending means adding a serializer to this package.
- **Security over convenience** — allow-lists, strict base64, no stacks, no prototype writes, field allow-lists.
- **Compact binary** — typed arrays and buffers travel as base64, not as number arrays (wire format change: all runtimes must run the same version).
- **Lossless edge cases** — invalid `Date`s round-trip as `value: null`; null-prototype objects deserialize to regular objects.
