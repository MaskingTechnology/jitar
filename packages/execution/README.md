
# Jitar Execution

The execution model of the [Jitar](https://jitar.dev) runtime: segments, procedures and their versioned implementations, and running them.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Holds the **in-memory model** of a Jitar application: segments, classes, procedures and their versioned implementations.
- **Runs procedures** locally: finds the implementation for a request, builds the call arguments, calls the function and wraps the outcome in a response.
- Provides the **shared vocabulary** of the runtime: requests and responses, runners, versions, access levels, run modes and status codes.

## Error handling

The execution manager distinguishes between execution and application errors:

* **Execution errors** (like a procedure that doesn't exist) are thrown and must be caught by the caller.
* **Application errors** (thrown by a procedure) aren't part of the execution process. They are caught and returned in a response, with the status code that matches the error.

## Versions

A procedure can have several implementations, each with its own version. A request for a version without an exact implementation runs the highest lower version.

## Architecture

The design of this package (context, structure, domain model, pipelines and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
