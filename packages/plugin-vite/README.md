
# Jitar Plugin for Vite

This plugin allows you to use [Vite](https://vitejs.dev/) to build your [Jitar](https://jitar.dev/) app.

## Installation

```bash
npm install --save-dev @jitar/plugin-vite
```

## Usage

The plugin needs to be added to the Vite config file. The following example is for a project with the client app in `src/app`.

```ts
// src/app/vite.config.ts
import { defineConfig } from 'vite';
import jitar, { type JitarConfig } from '@jitar/plugin-vite';

const jitarConfig: JitarConfig = {
  projectRoot: '../../',
  sourceRoot: '../',
  jitarUrl: 'http://localhost:3000',
  segments: [],
  middleware: []
};

export default defineConfig({
  root: './src/app',
  build: {
    outDir: '../../dist/app',
    emptyOutDir: true
  },
  plugins: [
    jitar(jitarConfig)
  ]
});
```

The Vite `root` must be the folder of the client app inside the source folder, like `src/app`. Files in the Vite root are included in the client as they are, so the build fails when the Vite root contains the source folder. Note that Vite uses the project folder when no root is set.

Compile the source files before starting or building the client, because the plugin reads the compiled procedures. The folder with the compiled files is the `source` in the Jitar configuration (`jitar.json`).

### Options

| Option | Required | Description |
|---|---|---|
| `projectRoot` | Yes | The folder with the Jitar configuration. Absolute, or relative to the Vite root. |
| `sourceRoot` | Yes | The folder with the source files of the application, like `src`. Absolute, or relative to the Vite root. |
| `jitarUrl` | Yes | The URL of the Jitar server during development. By default, Jitar uses `http://localhost:3000`. |
| `segments` | No | The names of the segments that run in the client. Empty by default, so all procedures run on the server. |
| `middleware` | No | The middleware of the client, as filenames relative to the source root. For example `./requesterMiddleware` for `src/requesterMiddleware.ts`. Empty by default. |
| `configurationFile` | No | The filename of the Jitar configuration, relative to the project root. The default is `jitar.json`. |
| `environmentFile` | No | The filename of an environment file, relative to the project root. Use it when the Jitar configuration contains environment variables, like `${SOURCE_FOLDER}`. |

## Vite options

The plugin sets two Vite options when they are missing in your configuration:

* **build.target** - `esnext`. Set a lower target to support older browsers.
* **server.proxy** - Forwards `/rpc` to the `jitarUrl`. Configure `/rpc` yourself if you need more options, like `changeOrigin`. The `jitarUrl` isn't used in that case.

## Local and remote modules

Modules with procedures in the configured `segments` run in the client. Procedures in all other segments are replaced by remote calls. Keep the following in mind:

* A module can't have both. The build fails when only some of its procedures are in the configured segments.
* A remote module only has its procedures. Place other code that the client needs, like constants and classes, in a separate module. Types are always available.
* Only modules in a segment file are replaced. When a segment refers to a module that re-exports a procedure (like an `index` file), import the procedure from that module. The module that contains its code is treated as shared, so importing it directly includes the code in the client.

## Development

The plugin reads the compiled procedures, the segment files and the Jitar configuration when the dev server starts. Changes to the client app and to modules that run in the client are picked up directly. After other changes, like adding a module, changing the parameters of a remote procedure or editing a segment file:

1. Build the Jitar application again, and restart the Jitar server.
2. Restart the Vite dev server by pressing `r` and `enter` in its terminal.

## Architecture

The design of this plugin (context, structure, module model, pipelines and design decisions) is described in [ARCHITECTURE.md](https://github.com/MaskingTechnology/jitar/blob/main/packages/plugin-vite/ARCHITECTURE.md). For the runtime as a whole, see the [global architecture](https://github.com/MaskingTechnology/jitar/blob/main/ARCHITECTURE.md).

For more information about Jitar:

* [Visit our website](https://jitar.dev)
* [Read the documentation](https://docs.jitar.dev)
