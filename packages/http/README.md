
# Jitar HTTP

The HTTP transport layer of the [Jitar](https://jitar.dev) runtime: everything that crosses the network between Jitar services.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- **Server side**: `HttpServer` exposes a Jitar server as an [Express](https://expressjs.com) application.
- **Client side**: `HttpRemote` lets services and clients call other services over HTTP. It runs in browsers and Node.js, except `provide()` (file provision), which uses `Buffer` and is server-only.
- Contains **no Jitar logic**: it translates between HTTP and Jitar requests and responses, and leaves decisions like access, trust keys and routing to the runtime.
- Keeps internal details out of error responses, and sets safe default response headers.

## Architecture

The design of this package (context, structure, routes, flows and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
