
# Jitar Analysis

This package provides application analysis tools for the [Jitar](https://jitar.dev) runtime.

For more information about Jitar:

* [Visit our website](https://jitar.dev)
* [Read the documentation](https://docs.jitar.dev).

## TOOLS

Two tools are provided:

* **Reflector** - Extensive reflection (modules, classes, functions, objects and instances)
* **Parser** - Code parsing (modules, statements, imports, exports, variables, functions and classes)

Both tools return the same model: an outline of a module, tailored to the Jitar runtime and named after the ECMAScript specification where the concepts are the same. Function bodies and expressions are kept as code, exactly as they are written in the source.

## KNOWN LIMITATIONS

The parser doesn't support everything JavaScript allows. For example:

```ts
// Supported
class Foo
{
    *generator1() { /* ... */ }

    async *generator2() { /* ... */ }

    static *#generator3() { /* ... */ }
}

const [ a, b = 42, ...others ] = myArray;
const { a, b: c = 42, d: { e }, ...others } = myObject;

// Unsupported (computed names)
class Bar
{
    *[Symbol.iterator]() { /* ... */ }
}

const { [key]: value } = myObject;
```

The full list of limitations is kept in [`AGENTS.md`](./AGENTS.md#known-limitations-parser).
