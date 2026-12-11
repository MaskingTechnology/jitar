# @jitar/health

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the health package. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the lifecycle, the loading or the evaluation of `HealthManager`: it holds the context, health model, lifecycles, key patterns and design decisions.

Decides whether a service is healthy by running its health checks (`name`, optional `timeout`, `isHealthy()`), loaded from health check files or added directly, and combining their results.

## Public surface

- `src/index.ts` (the only entry point) exports `States`, `State`, `HealthCheck` (type-only, re-exported by `jitar`) and `HealthManager`. Keep the export order and the `default as <Name>` pattern.
- The error classes stay internal: no other package handles them specifically (start and stop failures reach `@jitar/services` as service start-up and shut-down failures), so callers can't check them with `instanceof`. Export one only when another package needs to handle it specifically. Same as `@jitar/middleware`.
- Dependencies: `@jitar/sourcing` (`ModuleImporter`, type-only). Tests also use `ModuleNotLoaded`.
- `private: true`: not published on its own.

## Decisions

- **Exported states**: `States` and `State` are exported although no other package uses them yet, for symmetry with `@jitar/middleware`, so other packages can check the manager state without importing from `src/`. Do not remove the export without changing the middleware package too.
- **State guards**: `start()` only runs from `STOPPED` and `stop()` only from `STARTED`; otherwise they return without doing anything. On failure the state is rolled back and the error is wrapped in `StartingHealthManagerFailed` / `StoppingHealthManagerFailed`. The exception is `start()` while `STARTING`: it returns the running start (kept in `#starting`), so every caller waits for the health checks to be loaded and gets the same result or error. `stop()` needs no such guard because it never awaits, so it can't be called while `STOPPING`. Same strategy as `MiddlewareManager` in `@jitar/middleware`.
- **All-or-nothing start**: `start()` loads and validates every health check file before adding any of them, so a failed start leaves the registered checks as they were (checks added with `addHealthCheck()` before starting are kept).
- **One-shot lifecycle**: `start()` and `stop()` are meant to be called once, when the surrounding service starts and stops. Concurrent calls are safe (in standalone mode, `@jitar/runtime` shares one manager between the repository and the worker, which start it in parallel). `stop()` is a clean-up, not a pause: it clears **all** health checks, including those added with `addHealthCheck()`, and a next `start()` only reloads the files. Restarting a stopped manager is not supported, even though the guards allow it.
- **Duck-typed validation**: a health check is valid when its `isHealthy` is a function and its `name` is a string; `timeout` is not validated. `addHealthCheck()` throws `InvalidHealthCheck`; loading a file throws `InvalidHealthCheckModule`, which names the file, so a developer with several health check files knows which one is wrong.
- **Module loading via importer**: files are loaded through the injected `ModuleImporter`; the module's **default export** must be the health check instance (not a class). Checks are keyed by `name`; a check with the same name replaces the existing one.
- **Readonly contract**: `name` and `timeout` are readonly properties, so a check can use a getter, a `readonly` field or a plain object. Without a `timeout` (or with `undefined`) a check has no time limit.
- **Timeout via `Promise.race`**: a check with a `timeout` races a timer that resolves to `false`, so a slow check counts as unhealthy. The timer is cleared when the race settles, so no pending timer keeps the event loop alive (services evaluate their health periodically).
- **Failures are unhealthy, not errors**: throwing checks never propagate from `isHealthy()` / `getHealth()`; they result in `false`.

## Errors

| Error | Message | Kind |
|---|---|---|
| `InvalidHealthCheck` | `Invalid health check` | validation |
| `InvalidHealthCheckModule` | `Invalid health check in '{filename}'` | validation |
| `StartingHealthManagerFailed` | `Starting health manager failed` | lifecycle, takes `cause: unknown` |
| `StoppingHealthManagerFailed` | `Stopping health manager failed` | lifecycle, takes `cause: unknown` |

All extend `Error` directly: they are thrown while the service is configured or started and never reach the caller of a procedure (see `CODING_STANDARDS.md` → Errors). A new error that can reach that caller extends a base error from `@jitar/errors`, which then needs to be added back as a dependency.

## Testing

One spec, `test/HealthManager.spec.ts`, with fixtures in `test/fixtures/`:

- `healthChecks`: good, bad, duplicate name, throwing, timed out and in time checks, plus invalid ones.
- `modules`: health check files (valid, invalid, named export instead of default, non-existing) and their modules.
- `moduleImporter`: `MockModuleImporter`, which serves `modules` and throws `ModuleNotLoaded` for unknown files.
- `healthManagers`: one manager factory per scenario, plus `TestHealthManager`, whose failing `clearHealthChecks()` tests the roll-back of `stop()`.
- `healthResults`: the expected `getHealth()` maps.

The spec uses fake timers; advance them to test timeouts and check that no timer is left pending.

Scripts: `test`, `test-coverage` (v8), `lint`, `build` (to `./dist`), `clean`.
