
# Jitar Scheduling

Task scheduling for the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Runs **named, recurring tasks** at a fixed interval inside a Jitar runtime.
- Gives every server and client one **schedule manager**, started and stopped with the runtime.
- Never runs a scheduled task twice at the same time: the next run is scheduled after the previous one has finished. This holds per task instance: when a run exceeds the stop timeout, `removeTask()` returns while that run continues, so a new task registered under the same name can overlap it.
- Runs in Node.js and in the browser.

The runtime uses it for the gateway's worker monitor and the worker's reports to its gateway. It isn't available to applications.

## Architecture

The design of this package (context, structure, lifecycles and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
