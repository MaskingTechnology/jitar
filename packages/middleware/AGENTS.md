# @jitar/middleware

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information.

## Purpose

This package provides middleware support for the Jitar runtime. It manages a chain of middleware components that process requests in sequence, passing them through a handler chain until a final response is produced.

## Exports

Five items are exported from `src/index.ts` (the only entry point, `./dist/index.js`):

| Exported Symbol       | Type      | Description                                             |
|-----------------------|-----------|---------------------------------------------------------|
| `States`              | const     | Object defining the four lifecycle state constants      |
| `State`               | type      | Type alias for a valid state string                     |
| `Middleware`          | interface | Interface that all middleware must implement            |
| `NextHandler`         | type      | Type alias for the next handler function                |
| `MiddlewareManager`   | class     | Manages loading, lifecycle, and execution of middleware |

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/execution` | Core execution types (`Request`, `Response`, `StatusCodes`; tests also use `RunModes`, `Version`) |
| `@jitar/sourcing` | `ModuleImporter` interface for dynamically loading middleware modules (type-only import; tests also use `ModuleNotLoaded`) |

## Package structure

```
src/
├── index.ts                                ← Public API exports
├── MiddlewareManager.ts                    ← Core manager class
├── definitions/
│   └── States.ts                           ← Lifecycle state constants
├── errors/
│   ├── InvalidMiddleware.ts                ← Validation error
│   ├── InvalidMiddlewareModule.ts          ← Validation error
│   ├── StartingMiddlewareManagerFailed.ts  ← Lifecycle error
│   └── StoppingMiddlewareManagerFailed.ts  ← Lifecycle error
├── interfaces/
│   └── Middleware.ts                       ← Middleware interface
└── types/
    └── NextHandler.ts                      ← NextHandler type alias
```

## Architecture

### Overview

The middleware system follows the classic middleware chain pattern:

```
Request -> [Middleware1] -> [Middleware2] -> [Middleware3] -> Default Response
```

Each middleware can inspect or modify the request before calling `next()`, and inspect or modify the response after `next()` returns.

#### Middleware Interface

Every middleware must implement this interface:

```typescript
interface Middleware
{
    handle(request: Request, next: NextHandler): Promise<Response>;
}
```

The `handle` method receives the current `Request` and a `NextHandler` function. Calling `next()` passes control to the next middleware in the chain. If there is no next middleware, the chain falls through to a default `Response(StatusCodes.OK)`.

#### NextHandler Type

```typescript
type NextHandler = () => Promise<Response>;
```

A function that, when called, executes the next middleware in the chain (or returns a default response if none exists).

#### States Definition

The middleware manager tracks four lifecycle states:

```typescript
const States =
{
    STARTING: 'starting',
    STARTED: 'started',
    STOPPING: 'stopping',
    STOPPED: 'stopped'
} as const;
```

#### MiddlewareManager Class

The `MiddlewareManager` is the central orchestrator. It provides:

| Method                      | Description                                                       |
|-----------------------------|-------------------------------------------------------------------|
| `start()`                   | Loads all middleware files and transitions to `STARTED` state     |
| `stop()`                    | Clears all middleware and transitions to `STOPPED` state          |
| `loadMiddleware(filename)`  | Loads, validates and adds a single middleware from a file path    |
| `addMiddleware(middleware)` | Adds a middleware instance directly (validates `handle` is a function) |
| `getMiddleware(type)`       | Retrieves a middleware by its class type                          |
| `clearMiddlewares()`        | Removes all middleware from the chain                             |
| `handle(request)`           | Executes the middleware chain and returns a `Promise<Response>`   |
| `state` (getter)            | Returns the current lifecycle state                               |

The manager accepts a `ModuleImporter` and optional list of middleware file paths in its constructor. Middleware are executed in the order they are added.

### Decisions

- **Ordered chain**: Middleware are executed in the order they are added; the chain ends in a default `Response(StatusCodes.OK)`.
- **State guards**: `start()` only runs from `STOPPED` and `stop()` only from `STARTED`; otherwise they return without doing anything. On failure the state is rolled back and the error is wrapped in `StartingMiddlewareManagerFailed` / `StoppingMiddlewareManagerFailed`.
- **All-or-nothing start**: `start()` loads and validates every middleware file before adding any of them, so a failed start leaves the chain as it was (middleware added with `addMiddleware()` before starting is kept).
- **One-shot lifecycle**: `start()` and `stop()` are called once, when the surrounding runtime (`Client` / `Server` in `@jitar/runtime`) starts and stops. `stop()` is a clean-up, not a pause: it clears **all** middleware, including middleware added with `addMiddleware()`, and a next `start()` only reloads the middleware files. Restarting a stopped manager is not supported, even though the state guards allow calling `start()` again.
- **Duck-typed validation**: a middleware is valid when its `handle` is a function. `addMiddleware()` throws `InvalidMiddleware`; loading a file throws `InvalidMiddlewareModule`, which names the file, so a developer with several middleware files knows which one is wrong.
- **Module loading via importer**: Middleware files are loaded through the injected `ModuleImporter`, using the module's default export as the middleware instance.

## Coding Conventions

### Index Exports

`src/index.ts` re-exports all symbols using the `default as <Name>` pattern:

```typescript
export { default as States, type State } from './definitions/States';
export type { default as Middleware } from './interfaces/Middleware';
export type { default as NextHandler } from './types/NextHandler';
export { default as MiddlewareManager } from './MiddlewareManager';
```

Do not change the export order or naming convention in `index.ts`.

## Error Classes

Four error classes are defined in `src/errors/`:

| Error Class                       | Base Class    | Default Message                      |
|-----------------------------------|---------------|--------------------------------------|
| `InvalidMiddleware`               | `Error`       | "Invalid middleware"                 |
| `InvalidMiddlewareModule`         | `Error`       | "Invalid middleware in '{filename}'" |
| `StartingMiddlewareManagerFailed` | `Error`       | "Starting middleware manager failed" |
| `StoppingMiddlewareManagerFailed` | `Error`       | "Stopping middleware manager failed" |

### Error Class Pattern

All errors extend `Error` directly. None of them can reach the caller of a procedure: they are thrown while the runtime is configured or started, so they don't need a base error from `@jitar/errors` (see `CODING_STANDARDS.md` → Errors).

**Lifecycle errors** (`StartingMiddlewareManagerFailed`, `StoppingMiddlewareManagerFailed`) wrap the error that caused the failure:

```typescript
export default class <Name> extends Error
{
    constructor(cause: unknown)
    {
        super('Error message', { cause });
    }
}
```

**Validation errors** (`InvalidMiddleware`, `InvalidMiddlewareModule`) describe the invalid input, and name it when it is known:

```typescript
export default class InvalidMiddleware extends Error
{
    constructor()
    {
        super('Invalid middleware');
    }
}
```

### Rules

- **Class name**: PascalCase, matching the file name exactly.
- **Export**: `export default class`, never named exports.
- **File structure**: One class per file, no trailing whitespace beyond the closing brace and newline.
- **Lifecycle errors** (manager start/stop failures): Extend `Error` directly, accept a `cause: unknown` parameter.
- **Validation errors** (input/usage issues): Extend `Error` directly.

## Testing

Tests are located under `test/` and use Vitest. Fixtures are organized under `test/fixtures/`:

| Fixture File                    | Description                                               |
|---------------------------------|-----------------------------------------------------------|
| `filenames.fixture.ts`          | Middleware file names (existing, invalid, without default export, non-existing) |
| `middlewares.fixture.ts`        | Example middleware classes (First, Second, Third, Failing), their instances and an invalid middleware |
| `middlewareManagers.fixture.ts` | Pre-configured `MiddlewareManager` instances, one per state-changing scenario |
| `moduleImporter.fixture.ts`     | `MockModuleImporter` that serves the modules fixture      |
| `modules.fixture.ts`            | Modules per file name, with a middleware as default export (one uses a named export instead) |
| `index.ts`                      | Re-exports all fixtures                                   |

### Test Patterns

- Use `describe` / `it` blocks with nested `describe` for method-level grouping.
- Create fixture middleware that demonstrates the middleware chain behavior.
- Each middleware should modify the request (via `request.setHeader`) and/or the response (via `response.result`).
- The final middleware in a chain returns a new `Response(StatusCodes.OK, result)`.
- Assertions verify that all middleware executed in order (check headers and response result).

## Configuration

- Extends root `tsconfig.json` with `rootDir: ./src` and `outDir: ./dist`.
- Package is `private: true` — it is not published independently.
- TypeScript target: `esnext`, module: `esnext`, moduleResolution: `bundler`.
- Test coverage uses the `v8` provider via `vitest.config.ts`.

## Adding a New Middleware

1. Create a class that implements the `Middleware` interface.
2. Implement the `handle(request: Request, next: NextHandler): Promise<Response>` method.
3. Before calling `next()`, inspect or modify the request as needed.
4. After `next()` returns, inspect or modify the response as needed.
5. Return the response.

## Adding a New Error

1. Create a new file under `src/errors/<Name>.ts`.
2. Follow the appropriate error class pattern:
   - **Lifecycle errors** (manager start/stop failures): Extend `Error` directly, accept `cause: unknown`.
   - **Validation errors** (invalid input): Extend `Error` directly.
   - Only an error that can reach the caller of a procedure extends a base error from `@jitar/errors` (and needs that dependency added back).
3. Ensure the file has no trailing whitespace beyond the closing brace and a single newline.

## Adding a New State

1. Add the new state constant to `src/definitions/States.ts`.
2. Update any state transition logic in `MiddlewareManager` to handle the new state.
3. Ensure state guards in `start()` and `stop()` account for the new state.

## Commands

| Command                 | Script                  | Description             |
|-------------------------|-------------------------|-------------------------|
| `npm run test`          | `vitest run`            | Run tests               |
| `npm run test-coverage` | `vitest run --coverage` | Run tests with coverage |
| `npm run lint`          | `eslint`                | Lint source files       |
| `npm run build`         | `tsc -p tsconfig.json`  | Compile to `./dist`     |
| `npm run clean`         | `shx rm -rf dist`       | Remove build artifacts  |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
