---
description: Reference for @jitar/plugin-vite - options, Vite settings it changes, and its errors.
---

# Vite plugin

`@jitar/plugin-vite` integrates a Vite frontend with a Jitar application. For setup and workflow, see [Frontend integration](../develop/frontend).

```bash
npm install --save-dev @jitar/plugin-vite
```

Requires Vite 7 or higher.

```ts
import jitar, { type JitarConfig } from '@jitar/plugin-vite';

export default defineConfig({
    root: './src/app',
    plugins: [jitar({ projectRoot: '../../', sourceRoot: '../', jitarUrl: 'http://localhost:3000' })]
});
```

## Options

| Option | Required | Default | Description |
|:--|:--:|:--|:--|
| `projectRoot` | ✓ | | Folder with `jitar.json`. Absolute, or relative to the Vite root |
| `sourceRoot` | ✓ | | Folder with the source files, like `src`. Absolute, or relative to the Vite root. Must contain the Vite root, not be inside it |
| `jitarUrl` | ✓ | | The Jitar service in development. Used for the dev server proxy |
| `segments` | | `[]` | Names of the segments that run in the browser. All other functions are called remotely |
| `middleware` | | `[]` | Client middleware modules, relative to the source root, like `./app/authenticationMiddleware` |
| `configurationFile` | | `jitar.json` | The project configuration, relative to the project root |
| `environmentFile` | | | A `.env` file, relative to the project root, for variables in the project configuration |

## Vite settings

When missing from your configuration, the plugin sets:

| Setting | Value |
|:--|:--|
| `build.target` | `esnext`. Set a lower target for older browsers |
| `server.proxy['/rpc']` | `jitarUrl`. Configure `/rpc` yourself for more options, like `changeOrigin` |

## What it does

* Reads the compiled application, the segment files and `jitar.json` when the build or dev server starts.
* Replaces imports of modules with functions in other segments by remote implementations.
* Keeps modules in the configured `segments`, and modules in no segment, as they are.
* Adds a Jitar client to the page that sends calls to `document.location.origin`, with the configured segments and middleware.

## Errors

| Error | Cause and fix |
|:--|:--|
| `The option '<name>' is missing in the configuration of the Jitar plugin for Vite` | Add the required option |
| `The source root '<source>' can't be the same as, or inside, the Vite root '<root>'` | Set the Vite `root` to the client folder inside the source folder, like `src/app` |
| `Module '<file>' contains both local and remote procedures, place them in separate modules` | Split the module so all its functions are either in a browser segment or not |
| `Source module '<file>' is not part of the Jitar application` | Compile it to the `source` folder, or add it to `build.ignore` to include its original code. Restart the dev server afterwards |
| `Application segment not found '<name>'` | A name in `segments` doesn't match a segment file |
