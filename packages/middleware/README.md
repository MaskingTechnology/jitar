
# Jitar Middleware

Middleware support for the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package, which exports the `Middleware` and `NextHandler` types to applications.

## Purpose

- Runs every incoming (external) **request** through an ordered **middleware chain** before it reaches the procedure, and returns the resulting **response**. Internal calls, which a server makes to procedures it runs itself, skip the chain, so middleware authorization does not run on every call.
- Defines the `Middleware` contract that applications implement: a `handle(request, next)` function. A middleware can change the request before calling `next()`, and the response after it.
- Loads middleware from **middleware files**, whose default export is the middleware.

Every server and client of the runtime has one middleware manager. Applications use middleware for concerns like authentication, authorization and logging.

## Architecture

The design of this package (context, structure, middleware model, lifecycle and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
* [Middleware](https://docs.jitar.dev/develop/middleware.html)
