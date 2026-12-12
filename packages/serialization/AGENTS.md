# @jitar/serialization

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the dispatching, the recursion or a serializer: it holds the context, structure, core model, pipelines (dispatch, cycle and depth protection) and patterns (matching order, wire format, allow-lists, class reflection).

## Purpose

Serialization for end-to-end data transportation between Jitar runtimes (requests with the `serialized` data encoding). Supports primitives, BigInt, arrays, maps, sets, plain objects, class instances, errors, dates, Temporal values, regular expressions, URLs, typed arrays and buffers.

## Exports

| Exported Symbol     | Type             | Description                                                          |
|---------------------|------------------|----------------------------------------------------------------------|
| `ClassResolver`     | interface (type) | Resolves classes to/from string keys (`resolveKey`, `resolveClass`)  |
| `Serializer`        | class            | Root serializer dispatcher                                           |
| `SerializerBuilder` | class            | Builds a `Serializer` with all built-in serializers                  |

Only export what another package needs (the runtime builds the serializer, `@jitar/services` uses it). Everything else is internal: `ValueSerializer`, `SerializationContext`, the built-in serializers, the errors and the types. `ValueSerializer` is not an extension point, because an application can't register a serializer in the runtime. Callers don't catch specific errors: the status code follows from the `@jitar/errors` base (see [Error Classes](#error-classes)).

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/analysis` | `Reflector`, `ESClass`, `ESBindingIdentifier`, `ESBindingRest` and the `ESBindingPattern` type for class reflection in `ClassSerializer` |
| `@jitar/errors` | `BadRequest` and `NotImplemented` as bases of the deserialization errors, so invalid input maps to the right status code |

## Package structure

```
src/
├── index.ts                  ← Public exports
├── SerializationContext.ts   ← Per-call path and depth tracking
├── Serializer.ts             ← Root dispatcher
├── SerializerBuilder.ts      ← Builds the complete serializer
├── ValueSerializer.ts        ← Abstract base class of all serializers
├── errors/                   ← Package-level errors
├── interfaces/               ← ClassResolver
├── serializers/              ← Built-in serializers (errors/ for their errors)
├── types/                    ← Resolvable, Serialized, TypedArray (serialized/ for the wire types)
└── utils/                    ← Base64Converter
test/
├── *.spec.ts                 ← Serializer, SerializerBuilder, ValueSerializer (with/without parent), errors
├── fixtures/
├── serializers/              ← One spec per serializer, with fixtures/
└── utils/                    ← Base64Converter, with fixtures/
```

## Decisions

Each decision is a constraint for changes; the reason says when it may be revisited.

### Dispatching and recursion

- **Prepend on add**: `Serializer.addSerializer` uses `unshift`, so the last added serializer is matched first.
- **Recurse through the parent**: nested values go through `serializeOther` / `deserializeOther`, which call the parent `Serializer`. Without a parent they reject with `ParentSerializerNotSet` (they are `async`, so it never escapes synchronously).
- **Context is a parameter**: `Serializer.serialize` / `deserialize` take an optional `SerializationContext` (a new one per top-level call) and check every object: an object already on the current path throws `CyclicReferenceFound`; nesting deeper than the maximum depth (constructor argument, default 256) throws `MaximumDepthExceeded` (serialize) or `MaximumInputDepthExceeded` (deserialize). It is never kept on the instance, because one `Serializer` is shared by concurrent calls. Entering an object creates a new, immutable context, so parallel siblings never see each other's objects and a shared reference that is not a cycle is allowed (and copied). **Every serializer must pass the context it received** to `serializeOther` / `deserializeOther` and to any serializer it calls directly.
- **Async, one nested value after another**: every `serialize` / `deserialize` is `async` and returns `Promise<unknown>`. A recursing serializer awaits each nested value before the next (`for...of` with `await`), in both directions, never `Promise.all`: all built-in work is synchronous, so parallelism gains nothing, while sequential recursion keeps side effects (constructor calls) in order and doesn't create a promise per value of a large input. The recording serializer of `ordering.fixture.ts` tests this.

### Untrusted input

- **Built-in types come from allow-lists**: a `type` from the input is never looked up on `globalThis` (input could construct any global, like `Function`). `ErrorSerializer` (`BUILT_IN_ERRORS`) and `TypedArraySerializer` (`TYPED_ARRAYS`) look the type up by name in one list, used by `canSerialize`, `canDeserialize` and `deserialize`. An unknown type makes `canDeserialize` return `false`. A subclass is serialized as its nearest built-in type.
- **A `__proto__` key is data**: `JSON.parse` creates it as an own key, and plain assignment (`result[key] = value`) would call the prototype setter (`{"__proto__": {"isAdmin": true}}` gives `result.isAdmin === true`). `ObjectSerializer` iterates `Object.entries` and writes with `Object.defineProperty`. `ClassSerializer` assigns (so setters work), but only class model fields, which never include `__proto__`. Never write keys from input with plain assignment.
- **Class fields are an allow-list from the class model**: `ClassSerializer` only writes public members that are readable, writable and not constructor parameters (one predicate, `#isSerializableField`, for both directions). Other keys in `fields` are ignored, not rejected: this prevents mass assignment and keeps separately deployed segments with another version of the class working. The same model supplies the constructor arguments.
- **Base64 is validated strictly, in one place**: `Buffer.from(value, 'base64')` and `atob` accept invalid characters, whitespace and missing padding, silently producing other bytes. Serialization always pads, so `Base64Converter` checks a strict, padded pattern; `BufferSerializer` (`InvalidBufferString`, in both the `Buffer` and the `Uint8Array` path) and `TypedArraySerializer` (`InvalidTypedArray`) reject anything else. It uses `btoa` / `atob` because they exist in Node.js and the browser (`Uint8Array.toBase64` doesn't exist on Node.js 22 and 24); `BufferSerializer` still uses `Buffer` where it exists.
- **Error stacks are never sent**: a stack exposes server paths, dependency names and code structure, and one serializer serves every caller (workers and browser clients), so no switch could limit it to trusted traffic. `ErrorSerializer` leaves the stack out (also from a custom error's instance fields); a deserialized error keeps its own local stack and an incoming `stack` is ignored. Stacks are logged where the error is thrown: `Server.run` in `@jitar/runtime` logs failed procedures, with the stack for requests without the `serialized` data encoding.

### Wire format

- **Common shape**: every serialized value extends `Serialized` (`serialized` flag + `name`), so deserializers recognize their own output.
- **Plain objects are always marked** as `{ serialized: true, name: 'Object', entries }`, so application data that looks serialized (`{ serialized: true, name: 'BigInt', ... }`) can't be mistaken for it. The cost is a few bytes per object; serialized data only travels between Jitar runtimes (the plain RPC API doesn't use this package).
- **Plain means prototype `Object.prototype` or `null`**, not `constructor` or `instanceof Object`. `PrimitiveSerializer` takes `null` and every value whose `typeof` is not `object` or `function`, so an object is never passed through unserialized. A null-prototype object deserializes to a regular object; an object from another realm (`vm`, iframe) is rejected with `NoSerializerFound`.
- **Raw plain objects are accepted on deserialization**: server middleware runs outside the `LocalWorker` that (de)serializes, so arguments it adds and responses it creates arrive unserialized. `ObjectSerializer` therefore copies a plain object **without** an own `serialized` key. An object **with** that key is always a serialized value: a malformed or unknown one (like a `Buffer` in a runtime without `BufferSerializer`) is rejected with `NoDeserializerFound`. Known limitation: a raw value with a `serialized` key, or containing anything other than plain objects, arrays and primitives (a `Date`, a class instance, ...), is not handled correctly. Keep this when (de)serialization moves into middleware (planned): gateway and proxy middleware can't deserialize application classes, so their values still arrive raw.
- **Typed arrays are sent as base64**: `{ type, base64 }` of the viewed part of the buffer (a JSON number array is 3 to 4 times larger), the same encoding as `BufferSerializer`. There is no fallback for the old `bytes` array, so all segments, workers and clients must run the same version. The decoded length must be a multiple of `BYTES_PER_ELEMENT` (the constructor throws a `RangeError` otherwise); both checks throw `InvalidTypedArray`.
- **Invalid dates are values**: `DateSerializer` serializes an invalid `Date` as `value: null` and restores it as an invalid `Date`; an unparsable string throws `InvalidDateString`.
- **One serializer for all Temporal types**: `TemporalSerializer` stores the type name in `type` and `toString()` in `value`, and rebuilds with `Temporal[type].from(value)`. An unknown type throws `InvalidTemporalType`, an unparsable string `InvalidTemporalString`.

### Registration and composition

- **Runtime-specific types are always registered**: a value can be serialized in a runtime that has its type and deserialized in one that doesn't (a `Buffer` from Node.js in the browser, a Temporal value on Node.js 22). `BufferSerializer` and `TemporalSerializer` only serialize when their type exists; on deserialization without it, a buffer becomes a `Uint8Array` (the bytes stay usable, without the `Buffer` methods) and a Temporal value throws `TemporalNotSupported` (nothing to convert it to). `ClassSerializer` is only registered when a `ClassResolver` is provided.
- **Custom errors are built by the class serializer and completed by the error serializer**: `ErrorSerializer` handles every `Error`. For a custom error it uses the `ClassSerializer` it gets through its constructor (the parent would select the `ErrorSerializer` again) and stores the output in `instance`. It owns the native own properties (`message`, `stack`, `cause`): it removes them from the instance fields and restores `message` and `cause` after construction (overriding a message built by the constructor). `type` holds the nearest built-in ancestor. Without a `ClassSerializer`, custom errors are not supported.
- **Classes are reflected once**: reflection parses the source of the class and its parents, and the class check of `canSerialize` stringifies the constructor, both on every remote call. `ClassSerializer` caches the model (`#classModels`) and the check (`#classChecks`) per class, per serializer instance, in a `WeakMap` (so unused classes can be garbage collected). A value whose `constructor` is not a function (`{ constructor: 'class' }`) is not a class instance. Caching in `Reflector` (`@jitar/analysis`) would help every caller, but is out of scope.

## Coding Conventions

In addition to [`CODING_STANDARDS.md`](../../CODING_STANDARDS.md):

- **No `public` keyword**: members are public by default, private members use `#`.
- **`import type`** for every module that only provides a type, also to avoid the runtime import cycle `Serializer` ↔ `ValueSerializer`. `src/index.ts` re-exports types with `export type` and has no section comments.
- **No index-based loops**: use `for...of` (with `entries()` when the index is needed), array methods, or typed array conversions (`Array.from(new Uint8Array(...))`, `new Uint8Array(bytes)`).

## Writing New Serializers

Use `UrlSerializer` and `SerializedUrl` as the template.

1. Create `src/serializers/MySerializer.ts`, extending `ValueSerializer` (never implement the contract manually) with `canSerialize(value)`, `canDeserialize(value)` (checks `serialized === true`, the `name` and the payload shape), `serialize(value, context)` and `deserialize(value, context)`. Recurse with `this.serializeOther(value, context)` / `this.deserializeOther(value, context)`; serializers that don't recurse can leave `context` out.
2. Define `type SerializedMyType = Serialized & { ... }` in `src/types/serialized/SerializedMyType.ts`.
3. Throw a specific error for invalid input on deserialization, defined in `src/serializers/errors/` (see [Error Classes](#error-classes)).
4. Register it in `SerializerBuilder.build()` **after** every serializer that also accepts its values, so it is matched before them: `ErrorSerializer` after `ClassSerializer` (an error is a class instance), `BufferSerializer` after `TypedArraySerializer` (a `Buffer` is a `Uint8Array`). The order of serializers without overlap doesn't matter.
5. Don't export it from `src/index.ts`.

## Error Classes

The base class decides the status code a caller gets (`ErrorConverter` in `@jitar/execution`), so it follows the cause, not the serializer:

- Caused by the **input** (deserialization): extends `BadRequest` (400).
- Valid input that **this runtime can't handle**: extends `NotImplemented` (501).
- Caused by the **server's own values** (serialization) or a programming error: extends `Error` (500).

An error with both causes is split per direction (`ClassNotFound` / `ClassNotResolvable`, `MaximumInputDepthExceeded` / `MaximumDepthExceeded`). Messages quote input values (`Invalid URL string '${value}'`) and write type names as JavaScript does (`BigInt`, `Buffer`, `Temporal`, `URL`). `test/errors.spec.ts` checks the base of every error and pins the aligned messages (`ERROR_MESSAGES`).

### Package-Level Errors (`src/errors/`)

| Error | Base | Trigger |
|---|---|---|
| `ClassNotFound` | `BadRequest` | The class key of the input is not known by the resolver |
| `ClassNotResolvable` | `Error` | The class of a serialized value is not known by the resolver |
| `InvalidClass` | `BadRequest` | The class key of the input doesn't resolve to a class (or, for a custom error, to an `Error`) |
| `NoSerializerFound` | `Error` | No serializer matches; names the class of an object (from its prototype, ignoring an own `constructor`), or `typeof` for a primitive, a null-prototype object and an anonymous class |
| `NoDeserializerFound` | `BadRequest` | No deserializer matches; names the `name` of a serialized value (an object with an own `serialized` key), because JSON input is always `Object` or `Array` |
| `ParentSerializerNotSet` | `Error` | `serializeOther` / `deserializeOther` called without a parent |
| `CyclicReferenceFound` | `Error` | An object contains itself (only server values, JSON has no cycles); named like `NoSerializerFound` |
| `MaximumDepthExceeded` | `Error` | A serialized value is nested deeper than the maximum depth |
| `MaximumInputDepthExceeded` | `BadRequest` | A deserialized value is nested deeper than the maximum depth |

### Serializer-Specific Errors (`src/serializers/errors/`)

| Error | Base | Trigger |
|---|---|---|
| `InvalidBigIntString` | `BadRequest` | Invalid BigInt string |
| `InvalidBufferString` | `BadRequest` | Invalid (or unpadded) base64 for a Buffer |
| `InvalidDateString` | `BadRequest` | Invalid ISO date string |
| `InvalidRegExp` | `BadRequest` | Invalid RegExp source/flags |
| `InvalidTemporalString` | `BadRequest` | Invalid string for the Temporal type |
| `InvalidTemporalType` | `BadRequest` | Unknown Temporal type |
| `InvalidTypedArray` | `BadRequest` | Invalid (or unpadded) base64, or a length that is not a multiple of the element size |
| `InvalidUrlString` | `BadRequest` | Invalid URL string |
| `TemporalNotSupported` | `NotImplemented` | A Temporal value is deserialized in a runtime without `Temporal` |

## Type Definitions

Core types (`src/types/`): `Resolvable` (`{ key: string }`), `Serialized` (`{ serialized: boolean, name: string }`) and `TypedArray` (union of all typed array types).

Serialized types (`src/types/serialized/`) extend `Serialized` with:

| Type | Properties |
|---|---|
| `SerializedBigInt` | `value` (string) |
| `SerializedBuffer` | `base64` |
| `SerializedClass` | `key`, `args`, `fields` |
| `SerializedDate` | `value` (ISO string, or `null` for an invalid date) |
| `SerializedError` | `type` (nearest built-in error type), `message`, `cause?`, `errors?` (only `AggregateError`), `instance?` (`SerializedClass`, only custom errors) |
| `SerializedMap` | `entries: { keys, values }` |
| `SerializedObject` | `entries` (plain object) |
| `SerializedRegExp` | `source`, `flags` |
| `SerializedSet` | `values` |
| `SerializedTemporal` | `type` (Temporal type name, like `PlainDate`), `value` (ISO string) |
| `SerializedTypedArray` | `type`, `base64` |
| `SerializedUrl` | `value` (string) |

The folder also holds `SerializableObject` (`Record<string, unknown>`), used by `ObjectSerializer` and `ClassSerializer`.

## Testing

- Serializer specs: `test/serializers/<Name>Serializer.spec.ts`; fixtures: `test/serializers/fixtures/<name>.fixture.ts`, re-exported by `fixtures/index.ts`.
- A spec never constructs a serializer. They are built in `test/serializers/fixtures/serializers.fixture.ts` (`SERIALIZERS.ARRAY`, `SERIALIZERS.CUSTOM_ERROR`, ...) and aliased in the spec (`const serializer = SERIALIZERS.ARRAY;`). A recursing serializer gets a parent `Serializer` there with the serializers its nested values need, last added matched first (the custom error serializer after its class serializer). The `Serializer` tests use `test/fixtures/serializers.fixture.ts` the same way.
- A serializer called directly gets the context of a top-level call: `CONTEXTS.ROOT` (in both fixture folders), aliased as `const context = CONTEXTS.ROOT;` and passed to `serialize` / `deserialize` / `serializeOther` / `deserializeOther`. It's immutable, so it can be shared.
- Each serializer spec covers the serialization and deserialization round-trips, `canSerialize` / `canDeserialize` returning `true` for matching values, and the errors for invalid input on deserialization.
- `vitest.config.ts` passes `--harmony-temporal` so Temporal is available on Node.js 24. Temporal tests use `skipIf(TEMPORALS.SUPPORTED === false)` for runtimes without it (e.g. Node.js 22).
- Vitest doesn't type-check and `tsconfig.json` only includes `src`, so type errors in tests don't fail `test`, `lint` or `build`. Check them with `npx tsc --noEmit --ignoreConfig --target esnext --module esnext --moduleResolution bundler --strict --skipLibCheck --types node test/serializers/*.spec.ts test/utils/*.spec.ts test/*.spec.ts`. Deliberately invalid input that a fixture passes to a typed method is cast (`as unknown as <Type>`) with a comment.

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build the package (`tsc -p tsconfig.json`) |
| `npm run lint` | Lint the package (must pass before merging) |
| `npm run test` | Run all tests (`vitest run`) |
| `npm run test-coverage` | Run tests with coverage (only `src/**/*.ts`, so fixtures don't count) |
| `npm run clean` | Remove the `dist/` directory |
