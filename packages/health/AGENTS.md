# @jitar/health

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the health package. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the lifecycle, the loading or the evaluation of `HealthManager`: it holds the context, health model, lifecycles, key patterns and design decisions.

## Purpose

This package provides the service health system for the Jitar runtime. It manages the lifecycle of health monitoring, dynamically loads and executes health checks using `@jitar/sourcing`, evaluates overall and individual system health with timeout capabilities, and tracks health manager operational states.

## Exports

The package exports the following core classes, interfaces, and definitions from `src/index.ts`:

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `States` | object | Lifecycle state constants (`STARTING`, `STARTED`, `STOPPING`, `STOPPED`) |
| `State` | type | Type alias for a valid state string (`starting`, `started`, `stopping`, `stopped`) |
| `HealthCheck` | interface (type-only export) | Interface defining individual health check requirements, re-exported by `jitar` |
| `HealthManager` | class | Manages health checks lifecycle, loading, and evaluation |

The table follows the export order of `src/index.ts`; keep both in sync.

### Not exported

These members are internal on purpose:

| Symbol | Reason |
|--------|--------|
| `InvalidHealthCheck` | Thrown by `addHealthCheck()`, which no other package calls. |
| `InvalidHealthCheckModule` | Only reaches other packages wrapped in `StartingHealthManagerFailed`. |
| `StartingHealthManagerFailed` | Reaches `@jitar/services` as a start-up failure of the service, which is passed on and not handled specifically. |
| `StoppingHealthManagerFailed` | Same as `StartingHealthManagerFailed`, for stopping. |

Because the errors are not exported, callers can't check for them with `instanceof`. Export one only when another package needs to handle it specifically, and add it to the Exports table. Same as `@jitar/middleware`, whose error classes are internal too.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/sourcing` | `ModuleImporter` (type) for dynamically importing health check modules |

## Package structure

```
src/
├── HealthManager.ts                    ← Core controller: lifecycle, loading, and execution of health checks
├── index.ts                            ← Re-exports States, State, HealthCheck, HealthManager
├── definitions/
│   └── States.ts                       ← Lifecycle state constants and State type
├── errors/
│   ├── InvalidHealthCheck.ts           ← Invalid health check passed to addHealthCheck()
│   ├── InvalidHealthCheckModule.ts     ← Invalid (or missing) default export of a health check file
│   ├── StartingHealthManagerFailed.ts  ← Wraps startup failure cause
│   └── StoppingHealthManagerFailed.ts  ← Wraps shutdown failure cause
└── interfaces/
    └── HealthCheck.ts                  ← Health check contract
```

## Architecture

### Overview

- **`HealthManager` (`src/HealthManager.ts`)**: Core controller that manages startup, shutdown, dynamic health check module loading via `ModuleImporter`, registration, and execution of health checks with timeout enforcement.
  - Constructed with a `ModuleImporter` and an optional list of health check files.
  - `start()` (only from `stopped`): moves to `starting`, loads all configured health check files (default export of each module), then `started`. On failure it reverts to `stopped` and throws `StartingHealthManagerFailed`. A call made while `starting` returns the running start, so it settles with the same outcome.
  - `stop()` (only from `started`): moves to `stopping`, clears all health checks, then `stopped`. On failure it reverts to `started` and throws `StoppingHealthManagerFailed`.
  - `loadHealthCheck(filename)`, `addHealthCheck(healthCheck)`, `clearHealthChecks()`: manage registered checks (keyed by `name`, a check with the same name replaces the existing one). Loading and adding validate the check first.
  - `isHealthy()`: runs all checks in parallel; `true` only when all pass, `false` if any fails or throws.
  - `getHealth()`: returns a `Map<string, boolean>` with the result per check; a throwing check is reported as `false`.
- **`HealthCheck` (`src/interfaces/HealthCheck.ts`)**: Interface specifying:
  - `name`: readonly string identifier for the health check.
  - `timeout`: optional readonly number of milliseconds before the check counts as unhealthy; when it is left out (or `undefined`) the check has no timeout. Both are readonly properties, so implementations can use a getter, a `readonly` field or a plain object.
  - `isHealthy()`: async function returning `Promise<boolean>`.
- **`States` (`src/definitions/States.ts`)**: State definitions (`STARTING`, `STARTED`, `STOPPING`, `STOPPED`).
- **Errors (`src/errors/`)**:
  - `InvalidHealthCheck` (`Invalid health check`): thrown by `addHealthCheck()` for an invalid health check.
  - `InvalidHealthCheckModule` (`Invalid health check in '{filename}'`): thrown when loading a file whose default export is missing or not a valid health check. It names the file, so a developer with several health check files knows which one is wrong.
  - `StartingHealthManagerFailed`: wraps the startup failure cause.
  - `StoppingHealthManagerFailed`: wraps the shutdown failure cause.
  - All extend `Error` directly: they are thrown while the service is configured or started and never reach the caller of a procedure (see `CODING_STANDARDS.md` → Errors). A new error that can reach that caller extends a base error from `@jitar/errors`, which then needs to be added back as a dependency.

### Decisions

- **Exported states**: `States` and `State` are exported although no other package uses them yet, for symmetry with `@jitar/middleware`, which exports its states the same way (`@jitar/runtime` tests use it to check the manager state). This lets other packages check the health manager state without importing from `src/`. Do not remove the export without changing the middleware package too.
- **Duck-typed validation**: a health check is valid when its `isHealthy` is a function and its `name` is a string. `timeout` is not validated. `addHealthCheck()` throws `InvalidHealthCheck`; loading a file throws `InvalidHealthCheckModule`. Same validation approach as `MiddlewareManager` in `@jitar/middleware`.
- **All-or-nothing start**: `start()` loads and validates every health check file before adding any of them, so a failed start leaves the registered checks as they were (checks added with `addHealthCheck()` before starting are kept).
- **Timeout via `Promise.race`**: When a check defines a `timeout`, it races against a timer that resolves to `false`, so slow checks count as unhealthy. The timer is cleared when the race settles, so a finished check leaves no pending timer that keeps the event loop alive (services evaluate their health periodically).
- **Failures are unhealthy, not errors**: Throwing health checks never propagate from `isHealthy()` / `getHealth()`; they result in `false`.
- **Idempotent lifecycle**: `start()` and `stop()` return silently when not in the expected state, and roll back the state on failure. The exception is `start()` while `starting`: it returns the running start (kept in `#starting`), so every caller waits for the health checks to be loaded and gets the same result or error. `stop()` needs no such guard because it never awaits, so it can't be called while `stopping`. Same strategy as `MiddlewareManager` in `@jitar/middleware`.
- **One-shot lifecycle**: `start()` and `stop()` are meant to be called once, when the surrounding service starts and stops. Concurrent calls are safe (in standalone mode, `@jitar/runtime` shares one manager between the repository and the worker, which start it in parallel). `stop()` is a clean-up, not a pause: it clears **all** health checks, including those added with `addHealthCheck()`, and a next `start()` only reloads the health check files. Restarting a stopped manager is not supported, even though the state guards allow calling `start()` again.

## Coding Conventions

- **Class naming**: PascalCase (`HealthManager`, `InvalidHealthCheck`, etc.).
- **Exports**: `export default class` / `export default interface` / `export default` objects.
- **Dependencies**: Relies on `@jitar/sourcing` only.
- **Formatting**: Semicolons required, Allman brace style, newline at end of file.

## Testing

- Unit tests are located in `test/HealthManager.spec.ts`.
- Fixtures and mock health checks are located in `test/fixtures/`.

## Commands

| Command | Script | Description |
|---------|--------|-------------|
| `npm run build` | `tsc -p tsconfig.json` | Compile TypeScript source to `./dist` |
| `npm run test` | `vitest run` | Run unit tests with Vitest |
| `npm run test-coverage` | `vitest run --coverage` | Run test suite with code coverage |
| `npm run lint` | `eslint` | Lint source files |
| `npm run clean` | `shx rm -rf dist` | Remove build artifacts |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
