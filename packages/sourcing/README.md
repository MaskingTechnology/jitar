
# Jitar Sourcing

File and module access for the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Gives the rest of Jitar **one controlled way** to access the files and modules of an application.
- **File sourcing**: find (glob), check, read and write files below a root folder.
- **Module sourcing**: load ES modules with a dynamic `import()`.
- **Sandboxing**: every path is validated lexically to stay inside the root folder, and error messages never show absolute paths. Symlinks are followed, so a symlink inside the root that points outside it is not stopped.

Only local files and modules are supported. Remote sourcing is a placeholder that refuses every request.

## Architecture

The design of this package (context, structure, model, flows and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
