
# Jitar Configuration

The configuration of the [Jitar](https://jitar.dev) runtime: reads, completes and validates the configuration files.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Loads an optional **environment file** (`.env`) into `process.env`.
- Reads JSON configuration files, replaces `${VAR}` placeholders with environment values, and **validates** the result.
- Produces two configuration objects:
  - **RuntimeConfiguration**: the project layout and build settings, from `jitar.json`. Every field has a default.
  - **ServiceConfiguration**: the settings of one running service (gateway, worker, proxy, repository or standalone). It has no defaults.

A given file must exist and every used environment variable must be set, so a typo or a missing secret never falls back silently.

## Architecture

The design of this package (context, structure, configuration model, pipelines and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
