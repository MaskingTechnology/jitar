
#  Jitar Serialization

This package provides extensible serialization for end-to-end data transportation for the [Jitar](https://jitar.dev) runtime.

For more information about Jitar:

* [Visit our website](https://jitar.dev)
* [Read the documentation](https://docs.jitar.dev).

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
