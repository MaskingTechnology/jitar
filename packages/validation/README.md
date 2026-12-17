
# Jitar Validation

Data validation for the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Checks untyped data against a declarative **validation scheme**.
- Supports strings, integers, real numbers (with bounds), booleans, URLs, enumerations, groups and lists.
- Is always strict: unknown fields are rejected, also in nested groups.
- Returns a **result** with all errors as readable messages, and never throws.
- Runs in Node.js and in the browser.

Used where data enters the runtime: configuration files and HTTP input.

## Architecture

The design of this package (context, structure, scheme model, validation flow and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
