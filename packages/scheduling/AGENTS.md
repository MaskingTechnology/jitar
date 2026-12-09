# @jitar/scheduling

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing a lifecycle, a state transition or the stop behaviour: it holds the state diagrams, the timeout loop and the runtime integration.

## Purpose

Named, recurring tasks that run at an interval, managed by a `ScheduleManager` with a one-shot lifecycle. Internal to the runtime: the gateway's `worker monitor` (`WorkerManager`) and the worker's `worker report` (`LocalWorker`) in `@jitar/services`. `ServerBuilder` / `ClientBuilder` in `@jitar/runtime` create the manager; `Server` / `Client` start it last and stop it first. Runs in Node.js and in the browser (part of the `jitar/client` bundle).

## Public API

Only `ScheduleManager` and `States` / `State` are exported. `ScheduledTask`, `TaskStates`, `Task`, `TimeoutLimits` and the errors stay internal: callers refer to a task by its name, so they can't change it.

The API is kept minimal: only what the runtime uses (`start`, `stop`, `state`, `createTask`, `removeTask`). Starting or stopping a single task by name is left out until it's needed (for example for a task list); add it then, together with its tests.

## Behaviour to preserve

- **One-shot manager**: `start()` acts only from `CREATED`, `stop()` only from `STARTED`; everything else is a no-op. A second `stop()` during `STOPPING` returns before the manager is `STOPPED`. This is intentional (same as `MiddlewareManager`); the runtime stops the manager once.
- **Tasks before start** wait and start with the manager; on a started manager a new task starts immediately.
- **Warn at runtime, throw at construction**: duplicate names (existing task kept), unknown names, task failures and slow stops are logged as warnings, never thrown. Only an invalid `interval` (`InvalidInterval`) or `stopTimeout` (`InvalidStopTimeout`) throws, before anything is registered. Both must be a whole number in `TimeoutLimits` (1 … 2147483647), because `setTimeout` clamps anything else to ~1 ms and the task would run continuously. The configured intervals are validated again in `@jitar/configuration`. The errors extend `Error` directly, because they never reach a procedure caller.
- **No overlapping executions**: `setTimeout` chained after each execution, never `setInterval`. `start()` during `STOPPING` only flips the state back to `EXECUTING`; the running execution schedules the next one.
- **Bounded, non-cancelling stop**: a stop waits for the running execution at most `stopTimeout` ms, then logs and stops waiting; the task becomes `STOPPED` when its execution finishes.
- **Browser-safe timeouts**: `unref()` only when `setTimeout` returns an object (Node.js); browsers return a number.
- **Synchronous `start()`, asynchronous `stop()`**: starting only sets timeouts and can't fail, so no `Starting*Failed` / `Stopping*Failed` errors exist.

## Testing

- `ScheduledTask` is tested directly, even though it is internal.
- Tasks are `MemoryTask` doubles that count executions and can throw or take a duration; reset their counters in `beforeEach`.
- `SCHEDULED_TASKS` / `SCHEDULE_MANAGERS` are factories (`SCHEDULE_MANAGERS.STARTED()`): the lifecycle is one-shot and a stop only finishes with its execution, so every test builds its own instance.
- The logger writes to a `MemoryWriter`; log lines start with a timestamp, so assert them with `toMatch`.
- Use Vitest fake timers (`vi.advanceTimersByTimeAsync()`); simulate browser timeouts with `vi.stubGlobal('setTimeout', ...)` and `vi.unstubAllGlobals()`.
- Cover the state transitions and the manager lifecycle, including running executions.

## Verification

`@jitar/services` and `@jitar/runtime` use this package, so after a change run `npm run build:all` from the root, besides the package's `test` and `lint`.
