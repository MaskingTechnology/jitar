
# Jitar Health

The health system of the [Jitar](https://jitar.dev) runtime: decides whether a service is healthy.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package, which exports the `HealthCheck` type to applications.

## Purpose

- Decides whether a Jitar **service** is healthy by running its **health checks** and combining their results.
- Defines the `HealthCheck` contract that applications implement: a `name`, an optional `timeout` and an `isHealthy()` function.
- Loads health checks from **health check files**, whose default export is the health check.
- Never fails while checking: a check that fails, throws or times out counts as **unhealthy**.

Every server and client of the runtime has one health manager.

## Architecture

The design of this package (context, structure, health model, lifecycle and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
* [Health checks](https://docs.jitar.dev/develop/health-checks.html)
