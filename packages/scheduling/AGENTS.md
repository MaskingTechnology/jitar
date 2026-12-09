# @jitar/scheduling

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information.

## Purpose

This package provides task scheduling for the Jitar runtime: named, recurring tasks that run at a configurable interval, managed by a `ScheduleManager` with a one-shot lifecycle. The runtime uses it for the gateway's worker monitor and the worker's report to its gateway. It is not (yet) available to Jitar users.

## Exports

Three items are exported from `src/index.ts` (the only entry point, `./dist/index.js`):

| Exported Symbol   | Type     | Description                                                          |
|-------------------|----------|----------------------------------------------------------------------|
| `States`          | constant | Lifecycle states of the manager (`CREATED`, `STARTED`, `STOPPING`, `STOPPED`) |
| `State`           | type     | Union of the `States` values                                         |
| `ScheduleManager` | class    | Creates, removes, starts and stops named tasks; has its own lifecycle |

Not exported: `ScheduledTask`, `TaskStates` / `TaskState` and the `Task` type. Callers refer to a task by its name, so they can't change the task itself.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/logging` | `Logger` for task failures and warnings (unknown or duplicate names, a stop that exceeds its limit) |

## Package structure

```
src/
├── definitions/
│   ├── States.ts          ← Lifecycle states of the manager, with the derived State type
│   ├── TaskStates.ts      ← States of a scheduled task, with the derived TaskState type
│   └── TimeoutLimits.ts   ← Valid range for intervals and the stop timeout (1 … 2147483647)
├── errors/
│   ├── InvalidInterval.ts     ← Thrown by ScheduledTask for an interval outside TimeoutLimits
│   └── InvalidStopTimeout.ts  ← Thrown by ScheduleManager for a stop timeout outside TimeoutLimits
├── index.ts               ← Main entry point — re-exports States and ScheduleManager
├── ScheduleManager.ts     ← Manager — one-shot lifecycle, named tasks, graceful stop with a time limit
├── ScheduledTask.ts       ← Single recurring task — scheduling, execution and its state
└── types/
    └── Task.ts            ← Task type alias: () => Promise<void>
```

## Architecture

### Component Responsibilities

| Component | Responsibility |
|---|---|
| `ScheduleManager` | Owns the tasks by name, starts them while it is started, stops them (gracefully, within a time limit) |
| `ScheduledTask` | Runs one task at its interval with `setTimeout`, tracks whether it is scheduled, executing, stopping or stopped |
| `Task` | Type alias for an async function with no arguments and no return value |

### ScheduleManager

Constructor: `new ScheduleManager(logger, stopTimeout = 5000)`. Throws `InvalidStopTimeout` when `stopTimeout` is not a whole number from 1 to 2147483647.

| Member | Description |
|---|---|
| `state` | `States.CREATED`, `STARTED`, `STOPPING` or `STOPPED`. |
| `start()` | From `CREATED` only: sets `STARTED` and starts all tasks. Does nothing in any other state. |
| `stop()` | From `STARTED` only: sets `STOPPING`, stops all tasks (waiting for running executions), then sets `STOPPED`. |
| `createTask(name, task, interval?)` | Registers a task. On a started manager it starts immediately. A duplicate name logs a warning and keeps the existing task. An invalid interval throws `InvalidInterval` and registers nothing. |
| `removeTask(name)` | Removes the task and stops it, waiting for a running execution. |

- **One-shot lifecycle**: a manager is started once and stopped once. `start()` after `stop()` does nothing.
- **Concurrent stops are the caller's responsibility**: `stop()` returns immediately in any state other than `STARTED`, including `STOPPING`. A second `stop()` while the first is still waiting for running executions resolves before the manager is `STOPPED`. This is intentional and matches `MiddlewareManager`; the runtime only stops the manager once, behind the `Server` / `Client` lifecycle.
- **Unknown names** in `removeTask` log a warning (`Scheduled task '<name>' not found`) instead of throwing.
- **Graceful stop with a limit**: stopping a task waits for its running execution, at most `stopTimeout` ms. When the limit passes, the manager logs `Scheduled task '<name>' did not stop within <n>ms` and stops waiting; the task then stops when its execution finishes.

### ScheduledTask

Constructor: `new ScheduledTask(logger, name, task, interval = 5000)`. Throws `InvalidInterval` when `interval` is not a whole number from 1 to 2147483647.

| Member | Description |
|---|---|
| `name` | The name it is registered under. |
| `state` | `TaskStates.SCHEDULED`, `EXECUTING`, `STOPPING` or `STOPPED`. |
| `start()` | From `STOPPED`: schedules the next execution. From `STOPPING`: back to `EXECUTING`, and the running execution schedules the next one. Otherwise a no-op. |
| `stop()` | From `SCHEDULED`: clears the timeout. From `EXECUTING`: sets `STOPPING`. Resolves when no execution is running anymore. |

State transitions:

| From | Event | To |
|---|---|---|
| `STOPPED` | `start()` | `SCHEDULED` |
| `SCHEDULED` | timeout fires | `EXECUTING` |
| `SCHEDULED` | `stop()` | `STOPPED` |
| `EXECUTING` | execution finished | `SCHEDULED` |
| `EXECUTING` | `stop()` | `STOPPING` |
| `STOPPING` | `start()` | `EXECUTING` |
| `STOPPING` | execution finished | `STOPPED` |

- A single state holds both "should it keep running" and "what is it doing now", so a status overview can read it directly, and `STOPPING` shows a task that is stopped but still finishing its execution.
- `start()` during an execution never schedules a second loop, so executions never overlap, even when the task takes longer than its interval.
- Task errors are caught and logged as `Scheduled task '<name>' failed` with the error; they do not stop the loop.

### Use in the runtime

- `ServerBuilder` and `ClientBuilder` (`@jitar/runtime`) create the manager. `Server` and `Client` start it last in their `start()`, once everything the tasks use is started, and stop it first in their `stop()`. A failed start never starts it. Tasks created before the manager starts (for example while the services start) are started with it.
- Services only create a task when it needs to run: `WorkerManager.start()` creates `worker monitor`, a `LocalWorker` creates `worker report` after registering at its gateway. They remove it when they stop or deregister.

### Decisions

- **`setTimeout` over `setInterval`**: the next execution is only scheduled after the previous one completes, so executions never overlap.
- **Unref'd timeouts on Node.js only**: `.unref()` keeps scheduled tasks from holding the Node.js process open. Browsers return a number from `setTimeout`, so `unref` is only called when the timeout is an object; the package is part of the `jitar/client` bundle.
- **Errors don't stop the loop**: failures are logged as warnings and the task keeps running at its interval.
- **Tasks by name**: the manager identifies tasks by a unique name and never hands out the `ScheduledTask`, so callers can't change it. The names are the basis for exposing the task list later.
- **Minimal public API**: only what the runtime uses is public (`start`, `stop`, `state`, `createTask`, `removeTask`). Starting and stopping all tasks is private to the lifecycle. Starting or stopping a single task by name is left out until it's needed (for example for the task list); add it back then, together with its tests.
- **Synchronous starts, asynchronous stops**: starting only sets a timeout and cannot fail, so `start()` is synchronous (it is the last, infallible step of the `Server` / `Client` start). Stopping waits for running executions, so it returns a promise. No `Starting*Failed` / `Stopping*Failed` errors are needed, because nothing can fail; invalid values are rejected earlier, at construction.
- **Timeouts are validated twice**: `setTimeout` clamps an interval of `0`, a negative value, `NaN` or a value above `2147483647` to about 1 ms, so such a task would run continuously. The configured intervals (`monitorInterval`, `reportInterval`) are limited to `1 … 2147483647` by their validation scheme in `@jitar/configuration`, which gives the user a clear error at start-up. This package also guards its own contract: `ScheduledTask` throws `InvalidInterval` and `ScheduleManager` throws `InvalidStopTimeout` (same check as `RequestPool` / `InvalidPoolSize` in `@jitar/services`). The errors extend `Error` directly, because they never reach a procedure caller, and are not exported until a caller needs them.

## Coding Conventions

### File Organization

- **1 file per logical component** (class, type, error or definition).
- Definitions live under `src/definitions/`, errors under `src/errors/`, shared types under `src/types/`.
- Index file re-exports all public members.

### Exports

- **Classes and definitions**: `export default`.
- **Index files**: re-export using the `export { default as <Name> }` pattern.

### Private Fields

- Use JavaScript private syntax (`#`) for all private properties and methods.
- Private fields are declared at the top of the class body.

## Testing Conventions

### Test Structure

- Tests live in `test/`, named `<ComponentName>.spec.ts`. `ScheduledTask` is tested directly, even though it is internal.
- Use `vitest` with `describe`, `it`, `expect`.

### Fixtures and Timers

- Tasks are `MemoryTask` doubles (`test/fixtures/MemoryTask.ts`, instances in `tasks.fixture.ts`) that count their executions; they can optionally throw an error or take a duration. Their counters are reset in `beforeEach`.
- `SCHEDULED_TASKS` and `SCHEDULE_MANAGERS` are factories (`SCHEDULE_MANAGERS.STARTED()`): a manager's lifecycle is one-shot and a stop only finishes when its execution does, so every test builds its own instance.
- The logger writes to a `MemoryWriter` from `@jitar/logging`, so logged warnings can be asserted. Log lines start with a timestamp, so assert them with `toMatch`.
- Specs use Vitest fake timers (`vi.useFakeTimers()` / `vi.advanceTimersByTimeAsync()`); browser timeouts are simulated with `vi.stubGlobal('setTimeout', ...)` and `vi.unstubAllGlobals()`.

## Configuration

- Extends root `tsconfig.json` with `rootDir: ./src` and `outDir: ./dist`.
- Package is `private: true` — it is not published independently.
- TypeScript target: `esnext`, module: `esnext`, moduleResolution: `bundler`.
- Test coverage uses the `v8` provider via `vitest.config.ts`.

## Workflow

When working with this package:

1. **Read the source**: understand the component's role within the package.
2. **Follow naming conventions**: class names `PascalCase`, `#` for private, `camelCase` for methods.
3. **Use workspace aliases**: import from `@jitar/logging`, never relative paths across packages.
4. **Export through index files**: every public member must be re-exported via `src/index.ts`.
5. **Write tests**: cover the state transitions and the manager's lifecycle, including running executions.
6. **Run `npm run lint`** after making changes.
7. **Run `npm run test`** to verify all tests pass, and `npm run build:all` from the root, because `@jitar/services` and `@jitar/runtime` use this package.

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
