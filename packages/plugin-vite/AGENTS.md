# @jitar/plugin-vite

Extends the root [`AGENTS.md`](../../AGENTS.md). A Vite plugin that builds and serves the client app of a Jitar application: it replaces server procedures with remote calls and generates the bundle that starts the Jitar client.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing a Vite hook, the module resolving or loading, or the generated bundle: it holds the context, structure, module model, pipelines, key patterns and design decisions. The options and their user-facing behavior are in [`README.md`](./README.md#options); keep them in step with `PluginConfig`.

## Exports

`index.ts` exports only `viteJitar(pluginConfig: PluginConfig): Plugin` (default) and the type `JitarConfig` (public name of `PluginConfig`). Everything else is internal, including the error classes.

## Dependencies

Peer dependencies only; `vite` is also a dev dependency.

| Package | Usage |
| --- | --- |
| `jitar` | `LocalConfigurationManager` and `BuildHelper`; the generated bundle imports `ClientBuilder` and `HttpRemoteBuilder` from `jitar/client` |
| `vite` | Plugin types and `normalizePath` |

## Constraints

Keep these behaviors; they are deliberate. The reasons are in the [design decisions](./ARCHITECTURE.md#design-decisions).

- **Never leak server code**: `load` may only pass an application script through when `BuildHelper` includes it as local code, or when it matches `build.ignore`. Anything else throws `UnknownSourceModule`, also in the dev server. Don't add a silent fallback.
- **No source root in the Vite root**: `configResolved` throws `SourceInsideViteRoot` when they are the same or nested that way, because files in the Vite root pass through unchecked.
- **`config` returns only missing values**: Vite merges the result over the user configuration, so returning a value the user has set replaces it. The `esnext` build target is a default, not a requirement; the generated client also works with lower targets.
- **Imports are never rewritten**: Vite resolves them. Only the relative imports of a (virtual) segment are redirected, to the source root.
- **Middleware comes from the source root**, not from the compiled files, so it shares its state with the app.
- **Bundle import only in HTML pages and build entry scripts**: not in every script, because web workers have no `document`. `transform` adds it to the first line, so the sourcemaps stay usable. The dev server doesn't know its entries, so an app without an HTML page must import `jitar` itself.
- **`client.start()` is not awaited** in the bundle; early remote calls wait in the client's request pool.
- **No watching of compiled files**: the application is read once, in `buildStart`. The README documents the restart.

## Coding conventions

- **Relative imports need the `.js` extension** (`'./errors/UnknownSourceModule.js'`). This package is not bundled, so Node.js loads the compiled files directly. The tests run on `src/` and don't detect a missing extension.
- **Normalize paths** with Vite's `normalizePath()` and join them with `path.posix`, because Vite ids use forward slashes on every platform.
- **Compare folders** with `PathHelper.isInsideFolder()`, not a bare `startsWith`: `src/application` is not inside `src/app`.
- **Virtual module ids** live in `ModuleIds`; resolved ids have the `\0` prefix.
- **`MissingOption`** covers the required options at runtime, because JavaScript configurations aren't checked by the compiler. Add a new required option to `REQUIRED_OPTIONS`.

## Testing

- `viteJitar.spec.ts` builds and serves `test/fixtures/application` with Vite; don't call the hooks directly. Use the helpers in `clients.fixture.ts` and assert on the `CODE` markers (like `SERVER_CODE`) in the output.
- The fixture's `compiled/` files are maintained by hand: add a compiled version for each new application module in `src/`, unless the test is about a missing one.
- The tests need a built `jitar` package. Turbo takes care of this; when running `npm run test` in this folder, build it first.
