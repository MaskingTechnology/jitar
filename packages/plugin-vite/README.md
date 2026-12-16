
# Jitar Plugin for Vite

This plugin allows you to use [Vite](https://vitejs.dev/) to build your [Jitar](https://jitar.dev/) app.

## Installation

```bash
npm install --save-dev @jitar/plugin-vite
```

## Usage

The plugin needs to be added to the vite config file.

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import jitar, { JitarConfig } from '@jitar/plugin-vite'

const jitarConfig: JitarConfig = {
  sourceDir: 'src',
  targetDir: 'dist',
  jitarDir: 'domain',
  jitarUrl: 'http://localhost:3000',
  segments: [],
  middleware: []
}

export default defineConfig({
  root: './src/app',
  plugins: [
    jitar(jitarConfig)
  ]
})
```

The Vite `root` must be the folder of the client app inside the source folder, like `src/app`. Files in the Vite root are included in the client as they are, so the build fails when the Vite root contains the source folder. Note that Vite uses the project folder when no root is set.

The plugin accepts a configuration object with the following properties:

* **sourceDir** - The folder containing the app’s source files. In most cases, this is the `src` folder.
* **targetDir** - The folder where the app’s distribution files are output. In most cases, this is the `dist` folder.
* **jitarDir** - The folder containing the source files used by Jitar, relative to the source root. We typically use `domain` (which refers to `src/domain`), but feel free to use a different path.
* **jitarUrl** - The URL of the Jitar instance. By default, Jitar uses `http://localhost:3000`, but this can be changed in the Jitar configuration.
* **segments** - The segments to use for the client app. This should be an array of strings. The default value is an empty array.
* **middleware** - The middleware to use for the client app. This should be an array of filenames relative to the source folder, like `./requesterMiddleware` for `src/requesterMiddleware.ts`. The default value is an empty array.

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
