# @jitar/plugin-vite

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing a Vite hook, the module resolving or loading, or the generated bundle: it holds the context, module model, pipelines, key patterns and design decisions.

## Purpose

This package provides a Vite plugin for building Jitar applications. It integrates Jitar's client-side runtime with Vite's build pipeline, handling segment generation, bundle creation, and RPC proxy configuration.

## Exports

Single entry point (`.` → `./dist/index.js`, types `./dist/index.d.ts`), re-exported by `src/index.ts`:

| Exported Symbol | Type | Description |
|---|---|---|
| `default` (`viteJitar`) | function | `viteJitar(pluginConfig: PluginConfig): Plugin` — creates the Vite plugin |
| `JitarConfig` | type | Public alias for the internal `PluginConfig` type |

### `JitarConfig` (type alias for `PluginConfig`)

The public configuration type. The README describes the same options for users.

| Option | Required | Description |
|---|---|---|
| `projectRoot` | Yes | The folder with the Jitar configuration. Absolute, or relative to the Vite root. |
| `sourceRoot` | Yes | The folder with the source files of the application (e.g., `src`). Absolute, or relative to the Vite root. |
| `jitarUrl` | Yes | The URL of the Jitar server. Only used for the RPC proxy of the dev server. |
| `segments` | No | Array of segment names for the client app (default: `[]`). |
| `middleware` | No | Array of middleware filenames for the client app, relative to the source root (default: `[]`). |
| `configurationFile` | No | Filename of the Jitar runtime configuration, relative to the project root (default: `jitar.json`). |
| `environmentFile` | No | Filename of an environment file, relative to the project root. |

## Dependencies

No regular dependencies.

| Package | Kind | Usage |
| --- | --- | --- |
| `jitar` | peer (`>0.12`) | Provides `LocalConfigurationManager` and `BuildHelper`; the generated bundle imports `ClientBuilder` and `HttpRemoteBuilder` from `jitar/client` |
| `vite` | peer (`>=7`), dev (`^8.3.8`) | Provides Vite plugin infrastructure (`Plugin`, `ResolvedConfig`, `normalizePath`) |
| `node:path` | built-in | Path resolving and joining |

## Package structure

```
src/
├── definitions/        ← ModuleIds (virtual module ids)
├── errors/             ← MissingOption, SourceInsideViteRoot, UnknownSourceModule
├── types/              ← PluginConfig, PluginPaths
├── utils/              ← PathHelper
├── BundleGenerator.ts  ← Generates the client bundle
├── viteJitar.ts        ← Plugin function with the Vite hooks
└── index.ts            ← Re-exports viteJitar and the JitarConfig type
```

## Architecture

### Overview

`viteJitar(pluginConfig)` returns a Vite plugin object (name `jitar-plugin-vite`, `enforce: 'pre'`) implementing the lifecycle hooks below. It throws `MissingOption` when a required option is missing, because JavaScript configurations aren't checked by the compiler.

| Hook | Description |
|---|---|
| `config(userConfig)` | Sets defaults for the build target (ESNext) and the `/rpc` server proxy (the Jitar URL). |
| `configResolved(resolvedConfig)` | Resolves the Vite root, project root and source root, and checks that the Vite root doesn't contain the source root. |
| `buildStart()` | Loads the Jitar runtime configuration via `LocalConfigurationManager`, initializes `BuildHelper`, and reads the application. |
| `resolveId(id, importer)` | Resolves `jitar-bundle`, `jitar` and `segment:<name>` to their internal ids, and the imports of a segment to the source folder. |
| `load(id)` | Generates the code of the Jitar bundle, segments and remote modules. |
| `transform(code, id)` | Adds an import of the Jitar bundle to a script that is the entry of a build. |
| `transformIndexHtml()` | Adds a script that imports the Jitar bundle to every HTML page. |

### Plugin Lifecycle Details

#### `config(userConfig)`

Returns defaults for the values that are missing in the user configuration. Vite merges the result over the user configuration, so returning a value that the user has set would replace it:
- `build.target: 'esnext'` — a default, not a requirement. The generated client also works with lower targets.
- `server.proxy['/rpc']` — proxies RPC calls to the configured Jitar URL.

#### `configResolved(resolvedConfig)`

Computes all path references:
1. `paths.vite.input` — Vite root (the folder of the client app).
2. `paths.project.root` — Project root (resolved from `projectRoot` config).
3. `paths.project.source` — Source root (resolved from `sourceRoot` config).

`projectRoot` and `sourceRoot` can be absolute, or relative to the Vite root.

Throws `SourceInsideViteRoot` when the source root is the same as, or inside, the Vite root.

#### `buildStart()`

1. Creates a `LocalConfigurationManager` from `paths.project.root`.
2. Optionally loads an environment file if `environmentFile` is specified.
3. Loads the runtime configuration via `getRuntimeConfiguration(configurationFile)`.
4. Initializes `BuildHelper` and reads the application model.

#### `resolveId(id, importer)`

Handles five ID resolution cases:
1. `'jitar-bundle'` → `'\0jitar-bundle'` (virtual bundle).
2. `'jitar'` → `'\0jitar-bundle'` (redirects to the bundle).
3. `'segment:<name>'` → `'\0segment:<name>'` (virtual segment).
4. Relative imports of a segment → the file in the source folder, because a segment is virtual and has no folder of its own.
5. Everything else → `null` (pass through).

##### Original or remote code

`jitar build` writes multiple variants of a module (common, remote and one per segment). The client doesn't need these, because it has a fixed set of segments. `BuildHelper.generateModuleCode()` gives the code of a remote module. For all other modules it gives nothing, so Vite loads the original source file. Imports are never rewritten, so Vite resolves them.

#### `load(id)`

Handles four load cases:
1. `'\0jitar-bundle'` — Generates the full Jitar client bundle via `BundleGenerator`.
2. `'\0segment:<name>'` — Generates segment code via `BuildHelper.generateSegmentCode()`. Its imports are resolved by `resolveId`.
3. Scripts (`.js`, `.ts`, `.jsx`, `.tsx` and their `.c*` / `.m*` variants) inside `paths.project.source`, but not inside `paths.vite.input` or a `node_modules` folder:
   - part of the application (`BuildHelper.includesModule()`) → the remote code via `BuildHelper.generateModuleCode()`, or the original code when it's not remote;
   - matches `build.ignore` (`BuildHelper.ignoresModule()`) → `null`, so the original code is included;
   - otherwise → throws `UnknownSourceModule`.
4. Everything else → `null` (pass through).

#### `transform(code, id)`

Adds `import 'jitar-bundle';` to a script inside the project source that is the entry of a build (for builds that don't start from an HTML page). The import is put on the first line, so the sourcemaps stay usable. Returns `null` for everything else.

The dev server doesn't know which scripts are entries. An app that is served without an HTML page from Vite must import `jitar` itself during development.

#### `transformIndexHtml()`

Adds `<script type="module">import 'jitar-bundle';</script>` at the start of the `head` of every page. The order is `pre`, so Vite resolves and bundles the import.

### Decisions

- **A remote module only has its procedures**: Other exports of the module, like constants and classes, aren't available in the client. Importing one gives a "not exported" error. Types can be used, because they don't exist at runtime.
- **No mixed modules**: A module with procedures both inside and outside the configured segments fails the build (`MixedModule` in `@jitar/build`). Its original code would expose the server procedures.
- **Unknown source modules fail the build**: The original source can contain server code, so the plugin never passes it through silently. Only modules that match `build.ignore` are included as they are. This also applies to the dev server.
- **No watching of the compiled files**: The application is read once, in `buildStart`. A changed remote procedure also needs a new build and a restart of the Jitar server, so restarting the dev server is documented in the README instead.
- **The Vite root can't contain the source root**: Files inside the Vite root are passed through as client code, so server code in there would reach the client. Replacing them instead isn't an option, because app files are often compiled too and would be swapped for their compiled version. The Vite root must be the app folder inside the source root (e.g. `src/app`), not the project folder that Vite uses by default.
- **Middleware from the source root**: Middleware is loaded like any other source file. The compiled files in the Jitar target folder are a separate copy of the application, so a middleware from there wouldn't share its state with the app.
- **Virtual modules for the runtime**: The Jitar client bundle and segments are generated on the fly as Vite virtual modules instead of files on disk.
- **`jitar` redirects to the bundle**: Importing `jitar` in the client app resolves to the generated bundle, which re-exports `jitar/client`, so the client always exists before it's used. The bundle doesn't wait for `client.start()`; remote calls made during the start wait in the request pool of the client.
- **Auto-injected bundle import**: The bundle import is injected into the HTML pages, so apps need no manual bootstrap code. It doesn't depend on the order in which modules are transformed, because the dev server transforms modules again after a change and serves multiple pages.
- **Not in every app script**: Scripts are also used in web workers, where the bundle can't run because it needs `document`.
- **RPC via dev-server proxy**: `/rpc` is proxied to `jitarUrl`, unless the user configures a proxy for `/rpc`; the generated client uses `document.location.origin` as remote URL.

## Coding Conventions

- **ES Module** (`"type": "module"` in `package.json`).
- **Typescript** with `module: esnext` and `target: esnext` (inherited from root `tsconfig.json`).
- **Allman brace style** with `allowSingleLine: true` (from root ESLint config).
- **Single quotes** for strings (from `CODING_STANDARDS.md`).
- **No comments** except to explain the "why" (from `CODING_STANDARDS.md`).
- **Private members** use `#` prefix (from `CODING_STANDARDS.md`).
- **Path normalization** via Vite's `normalizePath()` for cross-platform compatibility.
- **Vite virtual modules** use the `\0` prefix convention.
- **Relative imports need the `.js` extension** (`'./errors/UnknownSourceModule.js'`). This package is not bundled, so Node.js loads the compiled files directly. The tests run on `src/` and don't detect a missing extension.

## Internal Types

### `PluginPaths`

The resolved paths of Vite and the project, set in `configResolved`:

```ts
type PluginPaths = {
    readonly vite: {
        readonly input: string;       // Vite root (e.g., src/app)
    };
    readonly project: {
        readonly root: string;        // Project root (the folder of jitar.json)
        readonly source: string;      // Source root (e.g., src)
    };
};
```

## Definitions

### `ModuleIds`

| Key | Value | Purpose |
|---|---|---|
| `JITAR` | `'jitar'` | Import of Jitar in the app, resolves to the bundle. |
| `CLIENT` | `'jitar/client'` | The Jitar client package. |
| `BUNDLE` | `'jitar-bundle'` | Virtual client bundle. |
| `RESOLVED_BUNDLE` | `'\0jitar-bundle'` | Resolved id of the bundle. |
| `SEGMENT_PREFIX` | `'segment:'` | Prefix of a virtual segment. |
| `RESOLVED_SEGMENT_PREFIX` | `'\0segment:'` | Prefix of the resolved id of a segment. |

## Helpers

### `PathHelper`

Checks and translates file paths. `isInsideFolder()` compares whole folder names, so `src/application` is not inside `src/app`. `toCompiledFilename()` gives the name of a source file in the Jitar application (`.tsx` → `.js`, `.mts` → `.mjs`).

### `isApplicationScript(id, paths)` (in `viteJitar.ts`)

Tells whether an id is a script that must be part of the Jitar application (or ignored).

### `BundleGenerator`

Generates the complete Jitar client bundle source code as a string. The generated code:

1. **Imports** `ClientBuilder` and `HttpRemoteBuilder` from `jitar/client`.
2. **Imports** each segment as `$S<n>` from `segment:<name>`.
3. **Imports** each middleware as `$M<n>` from its file path (the plugin joins the name with the source root).
4. **Declares** `remoteUrl` (from `document.location.origin`), `segments` array, and `middleware` array.
5. **Creates** `HttpRemoteBuilder` and `ClientBuilder`, builds the client, and calls `client.start()`.
6. **Re-exports** everything from `jitar/client`.

## Commands

| Command | Script | Description |
|---|---|---|
| `npm run build` | `tsc -p tsconfig.json` | Build with TypeScript |
| `npm run test` | `vitest run` | Run the tests. `viteJitar.spec.ts` builds and serves a fixture application with Vite |
| `npm run test-coverage` | `vitest run --coverage` | Run the tests with coverage |
| `npm run lint` | `eslint` | Lint with ESLint |
| `npm run clean` | `shx rm -rf dist` | Remove `dist/` directory |
| `npm run prepublishOnly` | `npm run clean && npm run build` | Runs `clean` then `build` automatically before publishing |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
