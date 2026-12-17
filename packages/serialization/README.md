
# Jitar Serialization

Serialization for end-to-end data transport in the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Converts runtime values into a **JSON-safe, self-describing** representation, and back.
- Enables **end-to-end transport** of rich values between Jitar runtimes (workers, gateways and clients), so a procedure receives and returns the same types as when it's called locally. The JSON transport sets a limit: values JSON can't represent, like `NaN` and `Infinity`, arrive as `null`.
- Treats incoming data as **untrusted**: every type is rebuilt from allow-lists, never from globals, and error stacks are never sent.

## Supported data types

* Primitives (boolean, number, string, null, undefined)
* BigInt
* Arrays / Maps / Sets
* Plain objects
* Class instances (of the classes the application exposes)
* Errors (the built-in error types and custom error classes)
* Dates
* Temporal values (Instant, ZonedDateTime, PlainDateTime, PlainDate, PlainTime, PlainYearMonth, PlainMonthDay, Duration), where the runtime supports Temporal
* Regular expressions
* URLs
* Typed arrays (Int8Array, Uint8Array, Float64Array, BigInt64Array, etc.)
* Buffers (deserialized as a Uint8Array in runtimes without Buffer)

Values that contain themselves (cyclic references) can't be serialized.

## Architecture

The design of this package (context, structure, model, pipelines and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

## Development

```bash
npm run build
npm run test
npm run lint
```

Run these in the package folder, or in the repository root for all packages. See [DEVELOPMENT.md](../../DEVELOPMENT.md) for setting up the repository.

## More information

* [Website](https://jitar.dev)
* [Documentation](https://docs.jitar.dev)
