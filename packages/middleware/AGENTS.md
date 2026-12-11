# @jitar/middleware

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing the lifecycle, the loading or the chain execution of `MiddlewareManager`: it holds the context, middleware model, lifecycles, key patterns and design decisions.

Runs requests through an ordered chain of middleware (`handle(request, next)`) until a response is produced. Each middleware may change the request before `next()` and the response after it.

## Public surface

- `src/index.ts` (the only entry point) exports `States`, `State`, `Middleware`, `NextHandler` and `MiddlewareManager`. Keep the export order and the `default as <Name>` pattern. The error classes stay internal.
- Dependencies: `@jitar/execution` (`Request`, `Response`, `StatusCodes`) and `@jitar/sourcing` (`ModuleImporter`, type-only). Tests also use `RunModes`, `Version` and `ModuleNotLoaded`.
- `private: true`: not published on its own.

## Decisions

- **Ordered chain**: middleware run in the order they are added; when the chain runs out, `next()` resolves to `new Response(StatusCodes.OK)`.
- **State guards**: `start()` only runs from `STOPPED` and `stop()` only from `STARTED`; otherwise they return without doing anything. On failure the state is rolled back and the error is wrapped in `StartingMiddlewareManagerFailed` / `StoppingMiddlewareManagerFailed`. The exception is `start()` while `STARTING`: it returns the running start (kept in `#starting`), so every caller waits for the middleware to be loaded and gets the same result or error. `stop()` needs no such guard because it never awaits, so it can't be called while `STOPPING`. Same strategy as `HealthManager` in `@jitar/health`.
- **All-or-nothing start**: `start()` loads and validates every middleware file before adding any of them, so a failed start leaves the chain as it was (middleware added with `addMiddleware()` before starting is kept).
- **One-shot lifecycle**: `start()` and `stop()` are meant to be called once (concurrent calls are safe, see State guards), when the `Client` / `Server` in `@jitar/runtime` starts and stops. `stop()` is a clean-up, not a pause: it clears **all** middleware, including middleware added with `addMiddleware()`, and a next `start()` only reloads the files. Restarting a stopped manager is not supported, even though the guards allow it.
- **Duck-typed validation**: a middleware is valid when its `handle` is a function. `addMiddleware()` throws `InvalidMiddleware`; loading a file throws `InvalidMiddlewareModule`, which names the file, so a developer with several middleware files knows which one is wrong.
- **Module loading via importer**: files are loaded through the injected `ModuleImporter`; the module's **default export** must be the middleware instance (not a class).
- **Runtime management API**: `loadMiddleware()`, `getMiddleware()` and `clearMiddlewares()` are public on purpose, for managing middleware at runtime in the future. No other package calls them yet; do not remove them or make them private.

## Errors

| Error | Message | Kind |
|---|---|---|
| `InvalidMiddleware` | `Invalid middleware` | validation |
| `InvalidMiddlewareModule` | `Invalid middleware in '{filename}'` | validation |
| `StartingMiddlewareManagerFailed` | `Starting middleware manager failed` | lifecycle, takes `cause: unknown` |
| `StoppingMiddlewareManagerFailed` | `Stopping middleware manager failed` | lifecycle, takes `cause: unknown` |

All extend `Error` directly: they are thrown while the runtime is configured or started and never reach the caller of a procedure (see `CODING_STANDARDS.md` → Errors). A new error that can reach that caller extends a base error from `@jitar/errors`, which then needs to be added back as a dependency. Validation errors name the invalid input when it is known.

## Adding a state

1. Add the constant to `src/definitions/States.ts`.
2. Update the state transitions in `MiddlewareManager`, including the guards in `start()` and `stop()`.

## Testing

One spec, `test/MiddlewareManager.spec.ts`, with fixtures in `test/fixtures/`:

- `filenames` / `modules`: middleware files (valid, invalid, named export instead of default, non-existing) and their modules.
- `moduleImporter`: `MockModuleImporter`, which serves `modules` and throws `ModuleNotLoaded` for unknown files.
- `middlewares`: `First`, `Second`, `Third`, `Failing` classes and instances, plus invalid middleware. Each sets request headers (`request.setHeader`) and prepends its number to `response.result`; `Third` ends the chain with `new Response(StatusCodes.OK, '3')`.
- `middlewareManagers`: one pre-configured manager per state-changing scenario.

Assert the chain order through the headers and the response result (e.g. `'123'`).

Scripts: `test`, `test-coverage` (v8), `lint`, `build` (to `./dist`), `clean`.
