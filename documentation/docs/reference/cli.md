---
description: Reference for the jitar command-line interface - init, build, start, help, version and about, with all options.
---

# CLI

```bash
jitar <command> [options]
```

Install it per project (`npm install jitar`, then use it in npm scripts or with `npx jitar`), or globally (`npm install -g jitar`).

| Command | Description |
|:--|:--|
| [`init`](#init) | Creates a new project from a template |
| [`build`](#build) | Builds the application: creates the segment bundles |
| [`start`](#start) | Starts a service |
| `help [command]` | Lists the commands, or the options of one command. Also `--help`, `-h` |
| `version` | Prints the installed version. Also `--version`, `-v` |
| `about` | Prints information about Jitar |

Running `jitar` without a command shows the help.

## Options syntax

* `--option=value` or `--option value`. A value that starts with `--` needs the `=` form.
* Every option needs a value.
* Unknown options are rejected: `Unknown option '<option>' for command '<command>'`.
* A missing required option fails with `Missing argument '<option>'`.

## init

Creates a project folder from a template.

```bash
jitar init --name=my-app --template=react
```

| Option | Required | Default | Description |
|:--|:--:|:--|:--|
| `--name` | ✓ | | Project name, used as the folder name. Letters, digits, `.`, `-` and `_`. Use `.` to create the project in the location itself |
| `--template` | ✓ | | `react`, `vue` or `backend` |
| `--location` | | `./` | The folder to create the project in |

The target folder must not exist or must be empty.

| Template | Contains |
|:--|:--|
| `react` | React frontend with Vite, a `sayHello` function, a standalone service |
| `vue` | Vue frontend with Vite, a `sayHello` function, a standalone service |
| `backend` | Three functions in two segments, with a single-process setup and a gateway with two workers |

## build

Reads the compiled application and the segment and resource files, and writes the bundles to the target folder.

```bash
jitar build --config=jitar.json --log-level=info
```

| Option | Default | Description |
|:--|:--|:--|
| `--config` | `./jitar.json` | The [project configuration](./project-configuration). A missing default file means all defaults are used |
| `--env-file` | | A `.env` file with environment variables for the configuration. Must exist when given |
| `--log-level` | `info` | `debug`, `info`, `warn`, `error` or `fatal` |

Compile TypeScript first: `jitar build` reads JavaScript from the `source` folder. It overwrites files in the `target` folder but doesn't remove old ones, so clean both folders first, for example with `rimraf build dist`. Otherwise removed or renamed modules stay behind.

## start

Starts a service.

```bash
jitar start --service=services/standalone.json --env-file=.env --log-level=info
```

| Option | Required | Default | Description |
|:--|:--:|:--|:--|
| `--service` | ✓ | | The [service configuration](./service-configuration) file |
| `--config` | | `./jitar.json` | The [project configuration](./project-configuration). The service loads its code from its `target` folder |
| `--env-file` | | | A `.env` file. Its variables are available to the configuration files and the application |
| `--log-level` | | `info` | `debug`, `info`, `warn`, `error` or `fatal` |

The service stops gracefully on `SIGINT` (Ctrl+C) or `SIGTERM`; a second signal stops it immediately.

## Exit codes

| Code | Meaning |
|:--:|:--|
| 0 | Success, or a service that stopped gracefully |
| 1 | The command failed. The reason is logged at `fatal` level, with its causes |
