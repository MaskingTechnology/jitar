
# Jitar Analysis

Code analysis for the [Jitar](https://jitar.dev) runtime: describes JavaScript modules as an outline of their imports, exports, declarations and classes.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Describes JavaScript modules as a **module outline**: imports, exports, declarations, class elements and parameters, as far as Jitar needs them.
- Offers two ways to get that outline:
  - **Parser** (static): from source code.
  - **Reflector** (dynamic): from loaded runtime objects (modules, classes, functions and instances).
- Both produce the same `ES*` model, named after the ECMAScript specification where the concepts are the same. The model can be adjusted in place, cloned and turned back into code with `toString()`.

Function bodies, expressions and initializers are kept as code, exactly as they are written in the source. They aren't analyzed.

Used by `@jitar/build` (rewriting modules and segments) and `@jitar/serialization` (reflecting classes).

## Known limitations

The parser doesn't support everything JavaScript allows:

1. **Computed element names**: class elements with a computed name, like `*[Symbol.iterator]()`, aren't supported. Static, async, private and generator elements are.
1. **Computed property destructuring**: destructuring with a computed key, like `const { [key]: value } = obj`, isn't supported.
1. **Array holes**: holes in array destructuring, like `const [, b] = arr`, aren't modeled.
1. **Code inside bodies is opaque**: imports, declarations and dynamic imports inside function bodies, expressions and initializers aren't analyzed, so the build doesn't rewrite their locations.
1. **Normalized output**: the code of bodies, expressions and initializers is kept as written, but the module structure is regenerated. Multiple declarators become separate declarations, value and anonymous default exports get a generated name, and exports are written as export lists.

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
