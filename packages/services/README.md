
# Jitar Services

The runtime services of [Jitar](https://jitar.dev): gateway, worker, repository and proxy.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Implements the **services** a Jitar server can run.
- Every service has a **local** variant, which does the work in this process, and a **remote** variant, which forwards it to another server.
- Holds no transport and no configuration logic: the network is hidden behind a `Remote` interface (implemented by `@jitar/http`), and the services are put together by `@jitar/runtime`.

## Services

### Runner services

Run procedures by their fully qualified name.

* **Worker**: runs the procedures of its segments locally, and forwards others to its gateway.
* **Gateway**: forwards requests to the workers that run the requested procedure, and spreads the load between them.

### Provider services

Provide files by their filename.

* **Repository**: holds and provides the files of the application.

### Hybrid services

Run requests and provide files.

* **Proxy**: forwards run requests to a gateway (or worker), and file requests to a repository.

A standalone server combines a repository and a worker in one process.

## Serialization

Managed by the **local worker** with the header `X-Jitar-Data-Encoding`, set to `serialized`.

If an incoming request has this header, the worker deserializes its data before running it, and serializes the response data.

Outgoing (remote) requests always set this header: the worker serializes the request data before sending it, and deserializes the response data.

## Architecture

The design of this package (context, structure, service model, flows and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
