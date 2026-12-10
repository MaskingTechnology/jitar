# @jitar/serialization

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information.

## Purpose

This package provides serialization for end-to-end data transportation within the Jitar runtime. It supports serialization and deserialization of primitives, BigInt, arrays, maps, sets, plain objects, class instances, errors, dates, Temporal values, regular expressions, URLs, typed arrays and buffers (the same list as `README.md`).

## Exports

| Exported Symbol     | Type             | Description                                                                 |
|---------------------|------------------|-----------------------------------------------------------------------------|
| `ClassResolver`     | interface (type) | Resolves classes to/from string keys (`resolveKey`, `resolveClass`)         |
| `Serializer`        | class            | Root serializer dispatcher                                                  |
| `SerializerBuilder` | class            | Factory for building a complete `Serializer` with all built-in serializers |

The exports are what other packages use (the runtime builds the serializer, `@jitar/services` uses it). Everything else is internal: `ValueSerializer`, `SerializationContext`, the built-in serializers, the error classes and the (serialized) types. `ValueSerializer` is not an extension point, because an application can't register a serializer in the runtime. Callers don't need to catch specific errors: the status code follows from their `@jitar/errors` base (see [Error Classes](#error-classes)). Only export something when another package needs it.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/analysis` | `Reflector`, `ESClass`, `ESBindingIdentifier`, `ESBindingRest` and the `ESBindingPattern` type for class reflection in `ClassSerializer` |
| `@jitar/errors` | `BadRequest` and `NotImplemented` as bases of the deserialization errors, so invalid input maps to the right status code |

## Package structure

```
src/
├── index.ts                          ← Public exports
├── SerializationContext.ts           ← Per-call path and depth tracking
├── Serializer.ts                     ← Root serializer dispatcher
├── SerializerBuilder.ts              ← Factory for building complete serializers
├── ValueSerializer.ts                ← Abstract base class for all serializers
├── errors/                           ← Package-level error classes
├── interfaces/                       ← Interface definitions (ClassResolver)
├── serializers/                      ← Built-in serializers
│   └── errors/                       ← Serializer-specific error classes
├── types/                            ← Type definitions (Resolvable, Serialized, TypedArray)
│   └── serialized/                   ← Serialized type definitions
└── utils/                            ← Utility classes (Base64Converter)
test/
├── Serializer.spec.ts                ← Serializer tests
├── SerializerBuilder.spec.ts         ← SerializerBuilder tests
├── ValueSerializer.spec.ts           ← serializeOther / deserializeOther with and without a parent
├── errors.spec.ts                    ← Base class and message of the error classes
├── fixtures/                         ← Test fixtures
├── serializers/                      ← Serializer-specific tests
│   └── fixtures/                     ← Serializer-specific fixtures
└── utils/                            ← Utility tests
    └── fixtures/                     ← Utility fixtures
```

## Architecture

### Overview

#### Class Hierarchy

```
ValueSerializer (abstract)
├── PrimitiveSerializer
├── ObjectSerializer
├── ClassSerializer (conditional)
├── ErrorSerializer
├── RegExpSerializer
├── BigIntSerializer
├── UrlSerializer
├── DateSerializer
├── TemporalSerializer
├── SetSerializer
├── MapSerializer
├── ArraySerializer
├── TypedArraySerializer
└── BufferSerializer
```

#### Key Components

- **`Serializer`**: Root class that manages a list of `ValueSerializer` instances. Dispatches `serialize()` and `deserialize()` calls to the first applicable serializer (matched via `canSerialize`/`canDeserialize`). `addSerializer` prepends, so the most recently added serializer is tried first. Throws `NoSerializerFound` / `NoDeserializerFound` when nothing matches.

- **`ValueSerializer`**: Abstract base class defining the serializer contract. Exposes `canSerialize`, `canDeserialize`, `serialize`, and `deserialize` as abstract methods. Provides `serializeOther` and `deserializeOther` for recursive serialization through the parent `Serializer` (set by `Serializer.addSerializer`).

- **`SerializerBuilder`**: Factory class that constructs a complete `Serializer` with all built-in serializers. Accepts an optional `ClassResolver` to enable class serialization.

- **`ClassResolver`**: Interface for resolving class names to/from string keys. Required by `ClassSerializer` for serializing class instances.

#### Serializer Matching Order

Serializers are matched in the order they are added (most recently added = highest priority). The `SerializerBuilder` adds serializers in this order (last added = matched first):

1. `PrimitiveSerializer` — primitives (`null` and every value whose `typeof` is not `object` or `function`)
2. `ObjectSerializer` — plain objects (prototype `Object.prototype` or `null`), always wrapped as `{ serialized: true, name: 'Object', entries }`; also deserializes raw plain objects without a `serialized` key
3. `ClassSerializer` — class instances (requires `ClassResolver`; only added when one is provided)
4. `ErrorSerializer` — built-in Error objects, and custom errors when a `ClassSerializer` is available
5. `RegExpSerializer` — RegExp objects
6. `BigIntSerializer` — BigInt values
7. `UrlSerializer` — URL objects
8. `DateSerializer` — Date objects
9. `TemporalSerializer` — Temporal objects (`Instant`, `ZonedDateTime`, `PlainDateTime`, `PlainDate`, `PlainTime`, `PlainYearMonth`, `PlainMonthDay`, `Duration`); only serializes when `Temporal` is defined
10. `SetSerializer` — Set objects
11. `MapSerializer` — Map objects
12. `ArraySerializer` — Array objects
13. `TypedArraySerializer` — TypedArray (Int8Array, Uint8Array, etc.)
14. `BufferSerializer` — Buffer (only serializes when `Buffer` is defined; deserializes to a `Uint8Array` without it)

### Decisions

- **Prepend on add**: `Serializer.addSerializer` uses `unshift`, so the most recently added (most specific) serializer is matched first.
- **Recursive delegation through the parent**: Nested values are (de)serialized via `serializeOther`/`deserializeOther`, which go back through the parent `Serializer`; calling them without a parent rejects with `ParentSerializerNotSet` (both are `async`, so the error never escapes synchronously).
- **Cycle and depth protection in the root**: `Serializer.serialize` / `deserialize` take an optional `SerializationContext` (a new one per top-level call). For every object it checks the context: an object already on the current path throws `CyclicReferenceFound`, and nesting deeper than the maximum depth (constructor argument, default 256) throws `MaximumDepthExceeded` on serialization and `MaximumInputDepthExceeded` (a `BadRequest`) on deserialization. The context is passed as a parameter, not kept on the instance, because one `Serializer` is shared by concurrent calls. Entering an object creates a new (immutable) context, so siblings (de)serialized in parallel never see each other's objects, and a shared reference that is not a cycle is still allowed (and copied). Every serializer must pass the context it received on to `serializeOther` / `deserializeOther` (and to any serializer it calls directly).
- **Async all the way**: All `serialize` and `deserialize` methods are `async` and return `Promise<unknown>`, and recurse sequentially (see below).
- **Nested values one after another**: a serializer that recurses awaits each nested value before it starts the next (`for...of` with `await`), in both directions, never `Promise.all`. All built-in serializers do synchronous work, so parallel recursion gains nothing; sequential recursion is the simplest, keeps the order of side effects (like constructor calls) predictable, and doesn't create a promise for every value of a large input at once. The tests check this with the recording serializer of `ordering.fixture.ts`.
- **Runtime-specific types are always registered**: a value can be serialized in a runtime that has its type and deserialized in one that doesn't (a `Buffer` from a Node.js worker in the browser, a Temporal value on Node.js 22). `BufferSerializer` and `TemporalSerializer` are therefore registered in every runtime, only serialize when their type exists, and handle the missing type on deserialization: a buffer becomes a `Uint8Array` (a `Buffer` is a `Uint8Array`, so the bytes stay usable, without the Buffer-specific methods), and a Temporal value throws `TemporalNotSupported`, because there is no equivalent to convert it to. `ClassSerializer` is only registered when a `ClassResolver` is provided.
- **One serializer for all Temporal types**: `TemporalSerializer` stores the Temporal type name in `type` and the ISO string from `toString()` in `value`, and rebuilds the value with `Temporal[type].from(value)`. Unknown types throw `InvalidTemporalType`; unparsable strings throw `InvalidTemporalString`.
- **Built-in types come from allow-lists**: serialized data can come from HTTP clients, so a `type` from the input is never looked up on `globalThis` (that would let input construct any global, like `Function`). `ErrorSerializer` (`BUILT_IN_ERRORS`) and `TypedArraySerializer` (`TYPED_ARRAYS`) keep a list of constructors, look the type up by name, and use the same list in `canSerialize`, `canDeserialize` and `deserialize`. An unknown type makes `canDeserialize` return `false`. A subclass is serialized as its nearest built-in type.
- **Typed arrays are sent as base64**: a JSON array of numbers is 3 to 4 times larger, so `TypedArraySerializer` sends the bytes of the viewed part of the buffer as base64 (`{ type, base64 }`, the same encoding as `BufferSerializer`). This changed the wire format (IMP-04) without a fallback for the old `bytes` array, so all segments, workers and clients must run the same version. The base64 is validated strictly (see below), and the decoded length must be a multiple of the type's `BYTES_PER_ELEMENT` (the typed array constructor throws a `RangeError` otherwise); both throw `InvalidTypedArray`.
- **Invalid dates are values**: an invalid `Date` (for example from parsing user input) has no ISO string, so `DateSerializer` serializes it as `value: null` and deserializes that back to an invalid `Date`. An unparsable string is still rejected with `InvalidDateString`.
- **Base64 is validated strictly, in one place**: `Buffer.from(value, 'base64')` and `atob` skip or accept invalid characters, whitespace and missing padding instead of throwing, so corrupt input would silently become different bytes. Serialization always produces padded base64, so `Base64Converter` (`src/utils`) checks the string against a strict, padded pattern, and `BufferSerializer` (`InvalidBufferString`, in both the `Buffer` and the `Uint8Array` path) and `TypedArraySerializer` (`InvalidTypedArray`) reject anything else. It encodes and decodes with `btoa` / `atob`, because they exist in Node.js and the browser (`Uint8Array.toBase64` doesn't exist on Node.js 22 and 24); `BufferSerializer` still uses `Buffer` where it exists.
- **Custom errors are built by the class serializer and completed by the error serializer**: `ErrorSerializer` handles every `Error`. For a custom error it gets the `ClassSerializer` through its constructor (not through the parent, which would select the `ErrorSerializer` again) and stores its output in `instance`. The native own properties (`message`, `stack`, `cause`) are not class members, so `ErrorSerializer` owns them: it removes them from the instance fields, and restores `message` and `cause` after the `ClassSerializer` has constructed the instance (overriding any message the constructor built). `type` holds the nearest built-in ancestor. Without a `ClassSerializer` (no `ClassResolver`), custom errors are not supported.
- **Error stacks are never sent**: a stack exposes server file paths, dependency names and code structure, and one serializer serves every caller of a runtime (other workers and browser clients alike), so no switch could limit it to trusted traffic. `ErrorSerializer` leaves the stack out (also from the instance fields of a custom error), and a deserialized error keeps its own local stack; a `stack` sent by an older runtime is ignored. The stack is only logged where the error is thrown: `Server.run` in `@jitar/runtime` logs failed procedures, with the stack for requests without the `serialized` data encoding.
- **Common serialized shape**: Every serialized representation extends the `Serialized` type (`serialized` flag + `name`) so deserializers can recognize their own output.
- **Plain objects are always marked**: `ObjectSerializer` wraps every plain object as `{ serialized: true, name: 'Object', entries }`. Every object it produces is therefore marked with its type, so application data that looks like a serialized value (for example `{ serialized: true, name: 'BigInt', ... }`) can't be mistaken for one. The cost is a few bytes per object. Serialized data only travels between Jitar runtimes (requests with the `serialized` data encoding); the plain RPC API doesn't use this package.
- **Plain objects are recognized by their prototype**: an object is plain when its prototype is `Object.prototype` or `null` (the `Object.create(null)` dictionary pattern), not by `constructor` or `instanceof Object`. `PrimitiveSerializer` checks `typeof`, so an object is never passed through unserialized. A null-prototype object deserializes to a regular object. An object from another realm (`vm`, iframe) is not plain and is rejected with `NoSerializerFound`.
- **A `__proto__` key is data, never a prototype**: `JSON.parse` creates `__proto__` as an own key, and assigning it (`result[key] = value`) calls the prototype setter, which replaces the prototype of the result (client input `{"__proto__": {"isAdmin": true}}` would give `result.isAdmin === true` without an own key). `ObjectSerializer` therefore iterates own entries (`Object.entries`) and writes them with `Object.defineProperty`, so the key stays an own data property and round-trips. `ClassSerializer` assigns fields (so setters keep working) instead of defining them, but only the fields of the class model (see below), which never include `__proto__`. Never write keys from input with plain assignment.
- **Class fields are an allow-list from the class model**: serialized data can come from HTTP clients, so `ClassSerializer` only assigns the fields that serialization writes: public members that are writable and readable and are not constructor parameters (one predicate, `#isSerializableField`, for both directions). Any other key in `fields` (unknown, read-only, a constructor parameter) is ignored, not rejected: this prevents mass assignment (`fields: { isAdmin: true }`), and separately deployed segments with a different version of a class keep working. The model (with the constructor parameter names) is reused for the constructor arguments and the fields.
- **Classes are reflected once**: reflecting a class parses its source (and that of every parent), and the class check of `canSerialize` converts the constructor to a string, both on the path of every remote call. `ClassSerializer` therefore caches the model with the constructor parameter names (`#classModels`) and the result of the class check (`#classChecks`) per class, per serializer instance, in a `WeakMap`, so a class that is no longer used can still be garbage collected. A value whose `constructor` is not a function (an own property, like `{ constructor: 'class' }`) is not a class instance. Caching in `Reflector` (`@jitar/analysis`) would help every caller, but is out of scope (see `REVIEW_RESULTS.md`).
- **Raw plain objects are accepted on deserialization**: server middleware runs outside the `LocalWorker` that (de)serializes, so arguments it adds and responses it creates reach the deserializer unserialized (for example a tenant object added as an argument, or returned as a response). `ObjectSerializer` therefore also deserializes a plain object that has **no** own `serialized` key, as a copy of a raw value. An object **with** that key is always a serialized value: a malformed one or one of an unknown type (like a `Buffer` in a runtime without `BufferSerializer`) is rejected with `NoDeserializerFound`. Known limitation: a raw value from middleware that has a `serialized` key, or that contains values other than plain objects, arrays and primitives (a `Date`, a class instance, ...), is not handled correctly. The workaround stays when ARC-03 moves the (de)serialization into middleware (planned, see `REVIEW_RESULTS.md`): gateway and proxy middleware can't deserialize application classes, so the values they add will still arrive raw.

## Coding Conventions

- **Allman brace style**: All opening curly braces go on the next line, except when `allowSingleLine: true` applies.
- **Private fields**: Use JavaScript private `#` prefix for private properties and methods.
- **Async all the way**: All `serialize` and `deserialize` methods are `async` and return `Promise<unknown>`, and recurse sequentially (see [Decisions](#decisions)).
- **No global pollution**: Do not export types or values to the global namespace unless shared across components.
- **Import order**: External dependencies first, core dependencies (`@jitar/*`) second, relative imports third, and type-only imports (`import type`) last, in their own block. Each block is sorted by path. A module that only provides a type is always imported with `import type`, also to avoid runtime import cycles (`Serializer` ↔ `ValueSerializer`). `src/index.ts` re-exports types with `export type` and has no section comments.
- **Single quotes**: Use single quotes for all strings.
- **Comments**: Use `//` comments sparingly; explain the *why*, not the *what*.
- **No `public` keyword**: members are public by default, private members use `#`.
- **No index-based loops**: use `for...of` (with `entries()` when the index is needed), array methods, or typed array conversions (`Array.from(new Uint8Array(...))`, `new Uint8Array(bytes)`), as `CODING_STANDARDS.md` → General Constructs prefers.

## Writing New Serializers

### Requirements

Every new serializer must:

1. **Extend `ValueSerializer`** — never implement the interface manually.
2. **Implement all four abstract methods**:
   - `canSerialize(value: unknown): boolean` — returns `true` if this serializer handles the value.
   - `canDeserialize(value: unknown): boolean` — returns `true` if this serializer can deserialize the value.
   - `serialize(value: unknown, context: SerializationContext): Promise<unknown>` — serializes the value.
   - `deserialize(value: unknown, context: SerializationContext): Promise<unknown>` — deserializes the value.
3. **Use `this.serializeOther(value, context)`** and **`this.deserializeOther(value, context)`** for recursive serialization of nested values, passing on the `SerializationContext` received by `serialize` / `deserialize`. These methods delegate to the parent `Serializer`, which dispatches to the next applicable serializer. Serializers that don't recurse can leave the `context` parameter out.
4. **Throw specific error types** for invalid input during deserialization (see existing serializer-specific errors in `src/serializers/errors/`).

### Serialization Pattern

All serializers follow a consistent pattern:

```typescript
export default class MySerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof MyType;
    }

    canDeserialize(value: unknown): boolean
    {
        const typed = value as SerializedMyType;

        return typed instanceof Object
            && typed.serialized === true
            && typed.name === 'MyType'
            && typeof typed.value === 'string';
    }

    async serialize(value: MyType): Promise<SerializedMyType>
    {
        return { serialized: true, name: 'MyType', value: /* ... */ };
    }

    async deserialize(object: SerializedMyType): Promise<MyType>
    {
        // Validate and reconstruct the original value
    }
}
```

### Serialized Type Convention

All serialized representations follow a common shape defined by the `Serialized` type:

```typescript
type Serialized =
{
    serialized: boolean,
    name: string
};
```

Each serializer-specific type extends `Serialized` with additional properties:

```typescript
type SerializedMyType = Serialized &
{
    value: string
};
```

Define the serialized type in `src/types/serialized/SerializedMyType.ts`.

### Registering a New Serializer

1. Create the serializer class in `src/serializers/MySerializer.ts`.
2. If the serializer needs custom errors, create them in `src/serializers/errors/`.
3. Define the serialized type in `src/types/serialized/SerializedMyType.ts`.
4. Register the serializer in `SerializerBuilder.build()`. The last serializer added is matched first, so add it **after** every serializer that also accepts its values, to be matched before them: `ErrorSerializer` comes after `ClassSerializer` (an error is a class instance), and `BufferSerializer` after `TypedArraySerializer` (a `Buffer` is a `Uint8Array`). The order of serializers whose values don't overlap doesn't matter.
5. Don't export the serializer from `src/index.ts`: the built-in serializers are internal (see [Exports](#exports)).

## Error Classes

The base class decides the status code a caller gets (`ErrorConverter` in `@jitar/execution`), so it follows the cause, not the serializer:

- Errors caused by the **input** (deserialization) extend `BadRequest` (400).
- Valid input that **this runtime can't handle** extends `NotImplemented` (501).
- Errors caused by the **server's own values** (serialization) or programming errors extend `Error` (500).

An error that can have both causes is split per direction (`ClassNotFound` / `ClassNotResolvable`, `MaximumInputDepthExceeded` / `MaximumDepthExceeded`). `test/errors.spec.ts` checks the base of every error.

Messages quote the values from the input (`Invalid URL string '${value}'`) and write type names as JavaScript does (`BigInt`, `Buffer`, `Temporal`, `URL`); `test/errors.spec.ts` pins the ones that were aligned (`ERROR_MESSAGES`).

### Package-Level Errors (`src/errors/`)

| Error | Base | Trigger |
|---|---|---|
| `ClassNotFound` | `BadRequest` | The class key of the input is not known by the resolver |
| `ClassNotResolvable` | `Error` | The class of a serialized value is not known by the resolver |
| `InvalidClass` | `BadRequest` | The class key of the input doesn't resolve to a class (or, for a custom error, to an `Error`) |
| `NoSerializerFound` | `Error` | No serializer matches the value type during serialization; names the class of an object (from its prototype, so an own `constructor` property is ignored), or `typeof` for a primitive, a null-prototype object and an anonymous class |
| `NoDeserializerFound` | `BadRequest` | No deserializer matches the value type during deserialization; names the `name` of a serialized value (an object with an own `serialized` key), because the class of JSON input is always `Object` or `Array` |
| `ParentSerializerNotSet` | `Error` | `serializeOther`/`deserializeOther` called without parent set |
| `CyclicReferenceFound` | `Error` | An object contains itself (directly or through nested values); only possible for server values, JSON input has no cycles; named like `NoSerializerFound` |
| `MaximumDepthExceeded` | `Error` | A serialized value is nested deeper than the `Serializer`'s maximum depth |
| `MaximumInputDepthExceeded` | `BadRequest` | A deserialized value is nested deeper than the `Serializer`'s maximum depth |

### Serializer-Specific Errors (`src/serializers/errors/`)

| Error | Base | Trigger |
|---|---|---|
| `InvalidBigIntString` | `BadRequest` | Invalid string during BigInt deserialization |
| `InvalidBufferString` | `BadRequest` | Invalid (or unpadded) base64 string during Buffer deserialization |
| `InvalidDateString` | `BadRequest` | Invalid ISO date string during Date deserialization |
| `InvalidRegExp` | `BadRequest` | Invalid source/flags during RegExp deserialization |
| `InvalidTemporalString` | `BadRequest` | Invalid string for the Temporal type during Temporal deserialization |
| `InvalidTemporalType` | `BadRequest` | Unknown Temporal type during Temporal deserialization |
| `InvalidTypedArray` | `BadRequest` | Invalid (or unpadded) base64, or a length that is not a multiple of the element size during TypedArray deserialization |
| `InvalidUrlString` | `BadRequest` | Invalid URL string during URL deserialization |
| `TemporalNotSupported` | `NotImplemented` | A Temporal value is deserialized in a runtime without `Temporal` |

## Type Definitions

### Core Types (`src/types/`)

| Type | Description |
|---|---|
| `Resolvable` | `{ key: string }` — base type for resolvable objects |
| `Serialized` | `{ serialized: boolean, name: string }` — base type for all serialized objects |
| `TypedArray` | Union type of all TypedArray types |

### Serialized Types (`src/types/serialized/`)

Each serialized type extends `Serialized` and adds type-specific properties:

| Type | Properties |
|---|---|
| `SerializedClass` | `key`, `args`, `fields` |
| `SerializedDate` | `value` (ISO string, or `null` for an invalid date) |
| `SerializedBuffer` | `base64` |
| `SerializedMap` | `entries: { keys, values }` |
| `SerializedSet` | `values` |
| `SerializedObject` | `entries` (plain object) |
| `SerializedTypedArray` | `type`, `base64` |
| `SerializedError` | `type` (nearest built-in error type), `message`, `cause?`, `errors?` (only for `AggregateError`), `instance?` (`SerializedClass`, only for custom errors) |
| `SerializedRegExp` | `source`, `flags` |
| `SerializedTemporal` | `type` (the Temporal type name, like `PlainDate`), `value` (ISO string) |
| `SerializedUrl` | `value` (string) |
| `SerializedBigInt` | `value` (string) |

The folder also contains `SerializableObject` (`Record<string, unknown>`), used by `ObjectSerializer` and `ClassSerializer`.

## Testing

### Running Tests

```bash
npm run test          # Run all tests
npm run test-coverage # Run tests with coverage
```

### Test Structure

- Serializer tests live in `test/serializers/<Name>Serializer.spec.ts`.
- Test fixtures live in `test/serializers/fixtures/<name>.fixture.ts`, re-exported by `fixtures/index.ts`.
- The serializers under test are built in `test/serializers/fixtures/serializers.fixture.ts` (`SERIALIZERS.ARRAY`, `SERIALIZERS.CUSTOM_ERROR`, ...) and aliased in the spec (`const serializer = SERIALIZERS.ARRAY;`); a spec never constructs a serializer. A serializer that recurses gets a parent `Serializer` there, with the serializers its nested values need, added in an order where the last one added is matched first (the custom error serializer is added after its class serializer). The `Serializer` tests use `test/fixtures/serializers.fixture.ts` the same way.
- A serializer called directly gets the context of a top-level call: `CONTEXTS.ROOT` (in both fixture folders), aliased as `const context = CONTEXTS.ROOT;` and passed to `serialize` / `deserialize` / `serializeOther` / `deserializeOther`. It's immutable, so it can be shared.
- Vitest doesn't type-check, and `tsconfig.json` only includes `src`, so type errors in the tests don't fail `npm run test`, `npm run lint` or the build. Check them with `npx tsc --noEmit --ignoreConfig --target esnext --module esnext --moduleResolution bundler --strict --skipLibCheck --types node test/serializers/*.spec.ts test/utils/*.spec.ts test/*.spec.ts`. Deliberately invalid input that a fixture passes to a typed method is cast (`as unknown as <Type>`) with a comment.
- Use `vitest` with `describe`/`it`/`expect`.
- `vitest.config.ts` passes `--harmony-temporal` to the test workers so Temporal is available on Node.js 24. Temporal tests use `skipIf(TEMPORALS.SUPPORTED === false)` for runtimes without it (e.g. Node.js 22).
- Each serializer test should cover:
  - Successful serialization round-trip
  - Successful deserialization round-trip
  - `canSerialize` returning `true` for matching types
  - `canDeserialize` returning `true` for matching serialized types
  - Error handling for invalid input during deserialization

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build the package (`tsc -p tsconfig.json`) |
| `npm run lint` | Lint the package (must pass before merging) |
| `npm run test` | Run all tests (`vitest run`) |
| `npm run test-coverage` | Run tests with coverage report (only `src/**/*.ts`, so the fixtures don't count) |
| `npm run clean` | Remove `dist/` directory |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
