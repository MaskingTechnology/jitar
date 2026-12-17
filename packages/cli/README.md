
# Jitar CLI

The command-line interface of the [Jitar](https://jitar.dev) runtime: the `jitar` executable.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package.

## Purpose

- Turns the command line of the `jitar` executable into a call of one **command**.
- Parses the arguments, resolves **aliases** (like `--help` and `-v`), checks the given **options** against the command and runs it.
- Does no real work itself: the commands delegate to the other Jitar packages.

## Commands

| Command | Description | Delegates to |
| --- | --- | --- |
| `help` | Shows the commands, or the options of one command | |
| `about` | Shows information about Jitar | |
| `version` | Shows the installed version | |
| `init` | Creates a new project from a template | `@jitar/init` |
| `build` | Builds the application | `@jitar/build` |
| `start` | Starts a service | `@jitar/runtime`, `@jitar/http` |

Run `jitar help <command>` to see the options of a command. The [documentation](https://docs.jitar.dev) describes them in full.

## Architecture

The design of this package (context, structure, command model, flows and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
