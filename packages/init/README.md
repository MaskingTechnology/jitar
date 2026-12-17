
# Jitar Init

Creates new [Jitar](https://jitar.dev) applications from a template.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package and used by the `jitar init` command.

## Purpose

- Creates a new Jitar **project** by copying one of the bundled **templates** to a project folder.
- Checks the names, the template and the project folder first, so a refused request leaves the file system untouched.
- Never overwrites: a project folder that isn't empty is refused.
- Holds the templates themselves: complete starter applications.

## Templates

| Template | Description |
| --- | --- |
| `backend` | An application without a frontend |
| `react` | An application with a React frontend, built with Vite |
| `vue` | An application with a Vue frontend, built with Vite |

The templates are in the [templates](./templates) folder. Every folder in it is a template.

```bash
jitar init --name=my-app --template=react
```

## Architecture

The design of this package (context, structure, template model, flows and design decisions) is described in [ARCHITECTURE.md](./ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](../../ARCHITECTURE.md).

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
