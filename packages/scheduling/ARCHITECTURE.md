# @jitar/scheduling — Architecture

High-level architecture of the scheduling package. For agent instructions and test conventions, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Runs **named, recurring tasks** (async functions) at a fixed interval inside a Jitar runtime instance.
- Gives the runtime one **`ScheduleManager`** per server or client, with a one-shot lifecycle that follows the server / client lifecycle.
- Internal to the runtime for now: used for the gateway's worker monitor and the worker's report to its gateway. Not exposed to Jitar users.

## Context

```mermaid
flowchart LR
    subgraph Runtime["@jitar/runtime"]
        SBU[ServerBuilder]
        CBU[ClientBuilder]
        SRV[Server]
        CLI[Client]
    end

    subgraph Services["@jitar/services"]
        WM["WorkerManager<br/>task: 'worker monitor'"]
        LW["LocalWorker<br/>task: 'worker report'"]
    end

    subgraph SCHED["@jitar/scheduling"]
        SM[ScheduleManager]
    end

    LOG["@jitar/logging<br/>Logger"]

    SBU -- creates --> SM
    CBU -- creates --> SM
    SRV -- "start() / stop()" --> SM
    CLI -- "start() / stop()" --> SM
    WM -- "createTask / removeTask" --> SM
    LW -- "createTask / removeTask" --> SM
    SM --> LOG
```

- **Builders** create the manager and inject it into the services and into `Server` / `Client`.
- **`Server` / `Client`** own the lifecycle: they start the manager **last** and stop it **first**.
- **Services** own the tasks: they create a task when it needs to run and remove it when they stop.
- **Only dependency**: `@jitar/logging` (`Logger`). Runs in Node.js and in the browser (part of the `jitar/client` bundle).

## Structure

```mermaid
flowchart TB
    subgraph Public["Public API (src/index.ts)"]
        SM[ScheduleManager]
        ST[States / State]
    end

    subgraph Internal["Internal"]
        TASK[ScheduledTask]
        TS[TaskStates / TaskState]
        TL["TimeoutLimits<br/>1 … 2147483647"]
        T["Task<br/>() => Promise&lt;void&gt;"]
        IST[InvalidStopTimeout]
        II[InvalidInterval]
    end

    SM -- "owns by name (Map)" --> TASK
    SM --> ST
    SM --> TL
    SM -. throws .-> IST
    TASK --> TS
    TASK --> TL
    TASK --> T
    TASK -. throws .-> II
```

| Component | Folder | Responsibility |
| --- | --- | --- |
| `ScheduleManager` | `src/` | Manager lifecycle, task registry by name, graceful stop with a time limit |
| `ScheduledTask` | `src/` | One recurring task: scheduling, execution, error logging, task state |
| `States` | `src/definitions/` | Manager states: `CREATED`, `STARTED`, `STOPPING`, `STOPPED` |
| `TaskStates` | `src/definitions/` | Task states: `SCHEDULED`, `EXECUTING`, `STOPPING`, `STOPPED` |
| `TimeoutLimits` | `src/definitions/` | Valid range for intervals and the stop timeout: the delays `setTimeout` honours |
| `InvalidInterval`, `InvalidStopTimeout` | `src/errors/` | Thrown by the constructors for a value outside `TimeoutLimits` |
| `Task` | `src/types/` | Type alias for the scheduled function |

- **Small public surface**: only `ScheduleManager` and `States` / `State` are exported. `ScheduledTask` stays internal, so callers can only refer to a task by its name.
- **Flat layout**: one file per component; constants in `definitions/`, errors in `errors/`, types in `types/`. Tests mirror `src/` in `test/`.

## Domain model

```mermaid
classDiagram
    class ScheduleManager {
        -scheduledTasks: Map~string, ScheduledTask~
        -logger: Logger
        -stopTimeout: number = 5000
        +state: State
        +start() void
        +stop() Promise~void~
        +createTask(name, task, interval = 5000) void
        +removeTask(name) Promise~void~
    }
    class ScheduledTask {
        -task: Task
        -interval: number
        -logger: Logger
        -timeout
        -execution: Promise~void~
        +name: string
        +state: TaskState
        +start() void
        +stop() Promise~void~
    }
    class Task {
        <<type>>
        async function without arguments
    }

    ScheduleManager "1" *-- "0..*" ScheduledTask : by name
    ScheduledTask --> Task
```

- **Name is the identity**: names are unique per manager. A duplicate `createTask` logs a warning and keeps the existing task; an unknown name in `removeTask` logs a warning.
- **Single state per task**: one value covers both intent ("should it keep running") and activity ("what is it doing"), so it can be read directly for a status overview.
- **Defaults**: interval `5000` ms per task, stop limit `5000` ms per manager. The manager owns both defaults: tasks are only created through `createTask`, which gives the logger and the interval to the task, so a `ScheduledTask` has no defaults of its own.
- **Valid range**: both must be a whole number from `1` to `2147483647`; the constructors throw otherwise, so an invalid task is never registered.

## Lifecycles

### Manager (one-shot)

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> STARTED: start() / start all tasks
    STARTED --> STOPPING: stop() / stop all tasks
    STOPPING --> STOPPED: all tasks stopped or limit passed
    STOPPED --> [*]
```

- `start()` only acts from `CREATED`, `stop()` only from `STARTED`; anything else is a no-op. A stopped manager can't be restarted.
- **Tasks before start**: tasks created on a `CREATED` manager wait and start with it. On a `STARTED` manager, a new task starts immediately.
- **Synchronous start, asynchronous stop**: starting only sets timeouts and can't fail; stopping waits for running executions.
- **Concurrent stops** are the caller's concern: a second `stop()` during `STOPPING` returns at once (same as `MiddlewareManager`).

### Task

```mermaid
stateDiagram-v2
    [*] --> STOPPED
    STOPPED --> SCHEDULED: start()
    SCHEDULED --> EXECUTING: timeout fires
    SCHEDULED --> STOPPED: stop() / clear timeout
    EXECUTING --> SCHEDULED: execution finished
    EXECUTING --> STOPPING: stop()
    STOPPING --> EXECUTING: start()
    STOPPING --> STOPPED: execution finished
```

- `STOPPING` means "stopped, but still finishing its execution".
- `start()` during `STOPPING` only flips the state back; the running execution schedules the next one. A second loop is never created.

## Key patterns

### Self-rescheduling timeout loop

```mermaid
sequenceDiagram
    participant ST as ScheduledTask
    participant TM as setTimeout
    participant T as Task
    participant L as Logger

    ST->>TM: schedule(interval), unref() on Node.js
    TM-->>ST: run()
    ST->>ST: state = EXECUTING
    ST->>T: await task()
    alt task throws
        ST->>L: warn("Scheduled task '<name>' failed", error)
    end
    alt state is STOPPING
        ST->>ST: state = STOPPED
    else
        ST->>TM: schedule next (state = SCHEDULED)
    end
```

- **`setTimeout`, not `setInterval`**: the next run is scheduled only after the previous one completes, so executions never overlap, even when a task takes longer than its interval.
- **Errors don't stop the loop**: failures are logged as warnings; the task keeps its interval.
- **Process-friendly**: on Node.js the timeout is `unref()`'d so scheduled tasks never keep the process alive. Browsers return a number, so `unref` is only called when the timeout is an object.
- **Execution promise**: the running execution is kept in `#execution`, so `stop()` can await it.

### Graceful stop with a time limit

```mermaid
sequenceDiagram
    participant C as Caller
    participant SM as ScheduleManager
    participant ST as ScheduledTask
    participant L as Logger

    C->>SM: stop() / removeTask(name)
    SM->>SM: race(task.stop(), stopTimeout)
    SM->>ST: stop()
    alt finishes in time
        ST-->>SM: resolved
        SM->>SM: clearTimeout(limit)
    else limit passes first
        SM->>L: warn("did not stop within <n>ms")
        Note over ST: execution continues in the background,<br/>task becomes STOPPED when it finishes
    end
    SM-->>C: resolved
```

- `stop()` stops all tasks in parallel (`Promise.all`); `removeTask()` removes the task from the registry first, then stops it with the same limit.
- The limit bounds how long a server / client shutdown waits on a slow task; it never cancels the task.

### Runtime integration

```mermaid
sequenceDiagram
    participant S as Server / Client
    participant P as Proxy / Worker (services)
    participant SM as ScheduleManager

    Note over S: start
    S->>P: start()
    P->>SM: createTask(name, fn, interval)
    Note over SM: CREATED: task waits
    S->>SM: start() (last, after a successful set up)
    Note over SM: tasks start running

    Note over S: stop
    S->>SM: await stop() (first)
    S->>P: stop()
    P->>SM: removeTask(name)
    Note over SM: already stopped, task is removed
```

- **Start last**: tasks only run once everything they use is started; a failed start never starts the manager.
- **Stop first**: the manager waits up to `stopTimeout` (5 s by default) for running tasks before the services stop; a task still running after that keeps running while shutdown proceeds.
- **Owner removes its task**: e.g. `LocalWorker` removes `worker report` when it deregisters, `WorkerManager` removes `worker monitor` when it stops.

### Coding patterns

- **Encapsulation**: `#private` fields and methods; read-only state via getters (`name`, `state`).
- **Const-object enums**: `States` / `TaskStates` are `as const` objects with a derived union type (`State`, `TaskState`).
- **Constructor injection**: `Logger` and timing values are passed in; defaults live in module-level constants.
- **Warn at runtime, throw at construction**: misuse at runtime (duplicate or unknown names, slow stops) and task failures are logged, never thrown. Only invalid construction values throw, before anything is registered or scheduled.

## Testing approach

```mermaid
flowchart LR
    MT["MemoryTask<br/>counts executions,<br/>optional error / duration"] --> SPEC[specs]
    FAC["SCHEDULED_TASKS / SCHEDULE_MANAGERS<br/>factories: new instance per test"] --> SPEC
    LOGF["Logger + MemoryWriter<br/>assert warnings"] --> SPEC
    FT["Vitest fake timers<br/>advanceTimersByTimeAsync"] --> SPEC
```

- Both `ScheduleManager` and the internal `ScheduledTask` are tested directly.
- Factories instead of shared instances, because the manager lifecycle is one-shot and a stop only finishes with its execution.
- Browser timeouts (numbers instead of objects) are simulated with `vi.stubGlobal('setTimeout', ...)`.

## Design decisions

- **Tasks by name, never by reference** — callers can't change a task; names are the basis for a future task list.
- **Minimal public API** — only what the runtime uses (`start`, `stop`, `state`, `createTask`, `removeTask`). Per-task start / stop by name is left out until it's needed.
- **Non-overlapping executions** — `setTimeout` chaining instead of `setInterval`.
- **Bounded, non-cancelling stop** — waiting is limited by `stopTimeout`; running work is allowed to finish.
- **Timeouts validated twice** — `setTimeout` clamps `0`, negative, `NaN` or too-large values to ~1 ms, which would make a task run continuously:

```mermaid
flowchart LR
    CFG["service config<br/>monitorInterval / reportInterval"] --> VS{"validation scheme<br/>@jitar/configuration"}
    VS -- "outside 1 … 2147483647" --> E1["ServiceConfigurationInvalid<br/>(clear error at start-up)"]
    VS -- valid --> SVC[WorkerManager / LocalWorker]
    SVC --> CT{"ScheduledTask constructor<br/>@jitar/scheduling"}
    CT -- "outside TimeoutLimits" --> E2[InvalidInterval]
    CT -- valid --> OK[task registered]
```

  - The configuration rejects user input with a message that names the field.
  - The package guards its own contract for every caller, like `RequestPool` / `InvalidPoolSize` in `@jitar/services`.
