# jitar

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the main `jitar` package. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the entry points or the Rollup configuration: it holds the context, the bundle model, the build and start pipelines and the design decisions.

The umbrella package: the only published Jitar package (`private: false`, Node `>=22`). It bundles the internal `@jitar/*` packages with Rollup and holds no logic of its own.

## Public surface

| Entry | Source | Output | Runs in |
| --- | --- | --- | --- |
| `jitar` | `src/lib.ts` | `dist/lib.js`, `dist/lib.d.ts` | Node.js |
| `jitar/client` | `src/client.ts` | `dist/client.js`, `dist/client.d.ts` | Browser |
| `jitar` binary | `src/cli.ts` | `dist/cli.js` | Node.js |

- **Shared exports**: both library entries export the error classes (`@jitar/errors`), the execution classes (`@jitar/execution`) and the `Middleware` / `NextHandler` types (`@jitar/middleware`).
- **`jitar` only**: `BuildHelper` (`@jitar/build`), `LocalConfigurationManager` (`@jitar/configuration`) and the `HealthCheck` type (`@jitar/health`).
- **`jitar/client` only**: `ClientBuilder` (`@jitar/runtime`) and `HttpRemoteBuilder` (`@jitar/http`).
- **Binary**: `cli.ts` reads the version from `../package.json` (`createRequire`; the path holds from `src/` and `dist/`), starts `Cli` from `@jitar/cli` and, on failure, logs with `Logger.fatal()` (`@jitar/logging`) and sets `process.exitCode = 1`.
- **Exports other packages rely on**: generated segment files import `JITAR_IMPORTS` (`packages/build/src/target/segment/Generator.ts`) from `jitar`, `@jitar/plugin-vite` imports `BuildHelper` and `LocalConfigurationManager` from `jitar`, and its generated bundle re-exports `jitar/client`. Removing or renaming one of these breaks them.

## Rules

- **Re-exports only**: no logic in `src/`. Add functionality to the internal package, export it there, then re-export it by name from the right entry. Type-only symbols use `export type`.
- **Browser-safe client**: `client.ts` must not import server-only packages (`@jitar/build`, `@jitar/configuration`, `@jitar/health`), and everything reachable from it must stay free of Node.js APIs.
- **One server build**: `cli.ts` and `lib.ts` stay inputs of the same Rollup build, so the runtime and application code share one copy of the classes (the runtime uses `instanceof Segment` and `instanceof BadRequest`).
- **Keep the bundle settings**: `mangle: false` (the runtime relies on names) and `treeshake.moduleSideEffects: false` (keeps server-only modules out of `client.js`).
- **Declarations per entry**: every library entry has a `type()` build in `rollup.config.js` and a `types` condition in the `exports` map. `dist/types/` is intermediate and excluded from the published files.
- **Dependencies**: the `@jitar/*` packages are `devDependencies`, because they are bundled. The runtime `dependencies` (`express`, `glob`, `mime-types`, `dotenv`) are the third-party packages of the bundled code; each one is also in `SERVER_EXTERNALS` (`rollup.definitions.js`).

## Commands

- `npm run build`: `clean` → `bundle` (`rollup -c`) → `copy` (`../init/templates` to `dist/templates`, used by `jitar init`) → `finalize` (`chmod +x dist/cli.js`). Turbo builds the `@jitar/*` packages first.
- `npm run lint`: ESLint.
- There is no `test` script. After a change, run the build and check the entries in `dist/`.
