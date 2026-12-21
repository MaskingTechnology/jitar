---
description: Reference for jitar.json, the project configuration - source, target, segments, resources, build.ignore and environment variables.
---

# Project configuration

`jitar.json` in the project root tells `jitar build` and `jitar start` where things are. It is optional: without it, all defaults apply. Use another file with `--config`.

```json
{
    "source": "./build",
    "target": "./dist",
    "segments": "./segments",
    "resources": "./resources",
    "build":
    {
        "ignore": ["app/**/*"]
    }
}
```

| Property | Default | Description |
|:--|:--|:--|
| `source` | `./src` | The **compiled** JavaScript of the application. For TypeScript projects this is the `outDir` of `tsc`, like `./build` |
| `target` | `./dist` | Where `jitar build` writes the bundles, and where `jitar start` loads code and assets from. Files are overwritten on every build; clean it before building |
| `segments` | `./segments` | Folder with the [segment files](./segment-configuration) (`*.json`, also in subfolders) |
| `resources` | `./resources` | Folder with the [resource files](../concepts/resources) (`*.json`) |
| `build.ignore` | `[]` | Glob patterns, relative to `source`, of modules to leave out of the build |

Paths are relative to the folder Jitar is started in.

::: danger
Never let `target` point to your source code: the build overwrites its files, and build scripts usually delete the folder first.
:::

## build.ignore

Ignored modules are not read, analysed or written to the target. Use it for compiled code that Jitar must not process, like a frontend compiled into the source folder.

The [Vite plugin](./vite-plugin) includes the original code of ignored modules in the browser bundle, so never ignore modules with backend code. Patterns match the compiled names: use `.js` for a `.ts` or `.tsx` file.

## Validation

Unknown properties and wrong types are rejected:

```txt
Invalid runtime configuration 'jitar.json'
 => Unknown field 'sources'
```

## Environment variables

Use `${NAME}` anywhere in the file. It is replaced with the environment variable before the JSON is parsed:

```json
{ "source": "${SOURCE_FOLDER}" }
```

* A variable that is not set fails with `Environment variable for '${NAME}' in '<file>' is not set`.
* Inside quotes the value is a string. Without quotes, it becomes part of the JSON, so `${PORT}` with `PORT=3000` is the number `3000`.
* Variables come from the process environment, and from the `--env-file` when given.

The same rules apply to [service configuration](./service-configuration) files.
