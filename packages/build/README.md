
# Jitar Build

The build process of the [Jitar](https://jitar.dev) runtime: turns the source of an application into code that Jitar can distribute.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Turns the **source** of a Jitar application (ES modules, segment files and resource files) into **target** code that the runtime can distribute.
- Splits modules per segment and generates **remote modules**, so procedures can be called across segments.
- Generates one `<segment>.segment.js` file per segment, which registers its classes and procedures with the runtime.

## Content

Two entry points are provided:

* **BuildManager**: builds the whole application to the target folder. Used by the `jitar build` command.
* **BuildHelper**: generates module and segment code on request. Used by the [Vite plugin](../plugin-vite/README.md).

## Architecture

The design of this package (context, structure, model, pipelines and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
