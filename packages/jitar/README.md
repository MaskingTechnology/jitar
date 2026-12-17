
# Welcome to Jitar!

[Jitar](https://jitar.dev) is a distributed runtime for JavaScript and TypeScript applications.

To install Jitar, just run:

```bash
npm install -g jitar
```

For more information about Jitar:

* [Visit our website](https://jitar.dev)
* [Read the documentation](https://docs.jitar.dev)

## Entry points

This package bundles the Jitar runtime into one package, with three entry points:

| Entry point | Runs in | Provides |
| --- | --- | --- |
| `jitar` | Node.js | The server library: error classes, execution classes, and the middleware and health check types |
| `jitar/client` | Browser | The client library: error classes, execution classes, the middleware types and the client builder |
| `jitar` binary | Node.js | The command line (`jitar init`, `jitar build`, `jitar start`, ...) |

## Architecture

This package holds no logic of its own: it bundles the internal `@jitar/*` packages of the [Jitar repository](https://github.com/MaskingTechnology/jitar). Its design (entry points, bundles and build) is described in [ARCHITECTURE.md](https://github.com/MaskingTechnology/jitar/blob/main/packages/jitar/ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](https://github.com/MaskingTechnology/jitar/blob/main/ARCHITECTURE.md).
