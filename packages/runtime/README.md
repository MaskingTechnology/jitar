
# Jitar Runtime

The client and server runtimes of [Jitar](https://jitar.dev).

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Provides the two **runtimes** of a Jitar process:
  * **Client**: runs procedures from a browser or remote application, through a remote gateway. Supports middleware.
  * **Server**: runs one configured service (gateway, worker, repository, proxy or standalone). Supports middleware, health checks and set up and tear down scripts.
- Builds each runtime from configuration with a **builder** (`ClientBuilder` and `ServerBuilder`).
- Provides the global function that the generated remote modules call to run a procedure in another segment.
- Keeps the server **transport-agnostic**: its operations (run, provide, health and worker management) are mapped onto HTTP routes by `@jitar/http`.

A process runs one runtime, which is started and stopped once.

## Architecture

The design of this package (context, structure, pipelines, lifecycle and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
* [Runtime services](https://docs.jitar.dev/fundamentals/runtime-services.html)
