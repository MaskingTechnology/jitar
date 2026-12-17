
# Jitar Logging

The logger of the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Provides a single, dependency-free `Logger`, used by all Jitar runtime packages.
- Filters messages by **log level** and formats them as `[ISO-8601][LEVEL] message`.
- Turns any value (primitives, objects, arrays, errors and circular structures) into a readable string, without ever throwing.
- Parses log levels given by users, like the `--log-level` option of the CLI.

## Log levels

From most to least detailed: `debug`, `info`, `warn`, `error` and `fatal`. Fatal messages are always logged.

## Architecture

The design of this package (context, structure, formatting rules and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
