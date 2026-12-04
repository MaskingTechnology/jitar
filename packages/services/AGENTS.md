# @jitar/services

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information.

## Purpose

This package provides the service layer for the Jitar runtime. It implements:

- **Runner services**: `Worker` (executes procedures locally, delegates to remote gateway) and `Gateway` (routes requests to appropriate workers).
- **Provider services**: `Repository` (stores and serves files by filename).
- **Hybrid services**: `Proxy` (combines runner and provider capabilities).
- **Fallback services**: `DummyProvider` and `DummyRunner` — lightweight no-op implementations used by the `LocalProxy` when a server does not need to provide files or run procedures.

The package is **private** (`"private": true`) — it is not published and is consumed only by other monorepo packages (e.g., `@jitar/runtime`).

## Exports

| Exported Symbol       | Type      | Description |
|-----------------------|-----------|-------------|
| `Remote`              | interface | Network-level abstraction for connect/disconnect, run, provide, worker management, and health |
| `RemoteBuilder`       | interface | Builds a `Remote` for a URL |
| `RequestPool`         | class     | `Runner` that queues requests and limits concurrent execution (default pool size 20, `InvalidPoolSize` below 1). Requests wait for the first `start()`; `stop()` cancels the queue and later requests with `RequestCancelled` until it starts again |
| `States`              | object    | Service state constants (`starting`, `available`, `unavailable`, `stopping`, `stopped`) |
| `State`               | type      | Type alias for a valid state string |
| `DummyProvider`       | class     | No-op `ProviderService` |
| `DummyRunner`         | class     | No-op `RunnerService` |
| `LocalGateway`        | class     | Gateway managing local workers |
| `RemoteGateway`       | class     | Gateway delegating to a remote |
| `WorkerManager`       | class     | Worker registry with procedure routing and monitoring |
| `LocalProxy`          | class     | Hybrid combining a `ProviderService` and a `RunnerService` |
| `LocalRepository`     | class     | Serves files from a `SourcingManager` |
| `RemoteRepository`    | class     | Proxies file requests to a remote |
| `HeaderKeys`          | object    | Request header names of the services (`JITAR_DATA_ENCODING`: `x-jitar-data-encoding`, `JITAR_TRUST_KEY`: `x-jitar-trust-key`); the trust key is also used by `@jitar/runtime` and `@jitar/http` |
| `LocalWorker`         | class     | Executes procedures via `ExecutionManager`, optionally registers at a gateway |
| `RemoteWorkerBuilder` | class     | Builds `RemoteWorker` instances from a `RemoteBuilder` |
| `RunnerService`       | interface | `Runner` + `Service` with procedure management |
| `ProviderService`     | interface | `Service` with `provide(filename)` |

**Not exported** (internal): error classes, `IdGenerator`, `TrustKeyComparer`, `StateManager`, `ReportedStateManager`, `WorkerBalancer`, `RemoteWorker` (other packages build it through `RemoteWorkerBuilder`), the `Service`, `Gateway`, `Worker` and `Repository` interfaces, state definitions (only `States` and the `State` type are exported; `PoolStates` is internal to `RequestPool`), `DataEncodings`, and fixture utilities.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/errors` | Base error classes (`ServerError`, `NotFound`, `Unauthorized`, `NotImplemented`) |
| `@jitar/execution` | Core execution types: `Request`, `Response`, `Runner`, `ExecutionManager`, `Implementation`, `ProcedureNotFound` |
| `@jitar/health` | `HealthManager` for health checks |
| `@jitar/scheduling` | `ScheduleManager`, `ScheduledTask` for periodic monitoring/reporting |
| `@jitar/serialization` | `Serializer` for (de)serializing request/response data |
| `@jitar/sourcing` | `File`, `SourcingManager`, `FileNotFound` for file serving |

All intra-monorepo imports use the `@jitar/...` workspace alias. Never use relative paths across `packages/`.

## Package structure

```
src/
├── index.ts                    ← Public exports
├── Service.ts                  ← Base service lifecycle interface
├── ProviderService.ts          ← Service + provide(filename)
├── RunnerService.ts            ← Runner + Service + procedure management
├── common/                     ← Shared infrastructure
│   ├── Remote.ts               ← Network abstraction
│   ├── RemoteBuilder.ts
│   ├── RequestPool.ts          ← Concurrency-limited request queue
│   ├── StateManager.ts         ← Service state machine
│   ├── ReportedStateManager.ts ← Time-based state degradation
│   ├── definitions/            ← States, PoolStates
│   ├── errors/                 ← InvalidPoolSize, RequestCancelled
│   └── utils/                  ← TrustKeyComparer
├── gateway/
│   ├── Gateway.ts              ← Gateway interface
│   ├── LocalGateway.ts         ← Manages local workers
│   ├── RemoteGateway.ts        ← Delegates to a remote
│   ├── WorkerManager.ts        ← Worker registry with procedure routing
│   ├── WorkerBalancer.ts       ← Round-robin load balancing
│   ├── errors/                 ← InvalidTrustKey, NoWorkerAvailable, UnknownWorker
│   └── utils/                  ← IdGenerator
├── worker/
│   ├── Worker.ts               ← Worker interface
│   ├── LocalWorker.ts          ← Executes procedures, handles serialization
│   ├── RemoteWorker.ts
│   ├── RemoteWorkerBuilder.ts
│   ├── definitions/            ← DataEncodings, HeaderKeys
│   └── errors/                 ← RequestNotTrusted
├── repository/
│   ├── Repository.ts           ← Repository interface (extends ProviderService)
│   ├── LocalRepository.ts      ← Serves files from SourcingManager
│   └── RemoteRepository.ts
├── proxy/
│   └── LocalProxy.ts           ← Hybrid provider + runner
└── dummy/
    ├── DummyProvider.ts        ← No-op provider
    └── DummyRunner.ts          ← No-op runner
```

## Architecture

### Overview

#### Domain directories

| Directory | Responsibility |
|---|---|
| `src/common/` | Shared infrastructure: `Remote` (network abstraction), `RemoteBuilder`, `StateManager`, `RequestPool`, `ReportedStateManager`, state definitions, and common errors. |
| `src/gateway/` | Gateway implementations: `LocalGateway` (manages local workers), `RemoteGateway` (delegates to a remote), plus `WorkerManager` (worker registry with procedure routing) and `WorkerBalancer` (round-robin load balancing). |
| `src/worker/` | Worker implementations: `LocalWorker` (executes procedures via `ExecutionManager`, optionally registers at a gateway), `RemoteWorker` (proxies to a remote), `RemoteWorkerBuilder`. |
| `src/repository/` | Repository implementations: `LocalRepository` (serves files from `SourcingManager`), `RemoteRepository` (proxies to a remote). |
| `src/proxy/` | `LocalProxy` — hybrid combining a `ProviderService` and a `RunnerService`. |
| `src/dummy/` | Fallback services: `DummyProvider`, `DummyRunner` — no-op implementations used by the `LocalProxy` when a server does not need to provide files or run procedures. |

#### Top-level interfaces

- `Service` — base lifecycle (`start`, `stop`, `state`, `isHealthy`, `getHealth`, `updateState`).
- `ProviderService extends Service` — adds `provide(filename)`.
- `RunnerService extends Runner, Service` — adds procedure management (`getProcedureNames`, `hasProcedure`, `trustKey`).
- `Worker extends RunnerService` — adds `id`, `isAvailable`, `reportState`.
- `Gateway extends RunnerService` — adds worker management (`addWorker`, `reportWorker`, `removeWorker`).
- `Repository extends ProviderService` — no additional methods (internal).
- `Remote` — network-level abstraction for connect/disconnect, run, provide, worker management, and health.

#### The Proxy Pattern

The services don't contain a proxy themselves. `@jitar/runtime` (`ServerBuilder`) wraps the service of every server in a `LocalProxy`, which holds a `RunnerService` and a `ProviderService`, so every server has both `run()` and `provide()` endpoints. A role the server doesn't fill gets a dummy:

- **Gateway**: `LocalGateway` runner, `DummyProvider`.
- **Worker**: `LocalWorker` runner (delegates to a `RemoteGateway` when it has one), `DummyProvider`.
- **Repository**: `DummyRunner`, `LocalRepository` provider.
- **Proxy**: `RemoteGateway` runner, `RemoteRepository` provider.
- **Standalone**: `LocalWorker` runner (without gateway), `LocalRepository` provider.

#### State machine

All services use `StateManager` with five states: `starting`, `available`, `unavailable`, `stopping`, `stopped`. The dummies are the exception: `DummyProvider` and `DummyRunner` are always `available`. The `ReportedStateManager` extends this with time-based degradation (unavailable after 6s, stopped after 18s without a report; thresholds are configurable via the constructor and `RemoteWorkerBuilder`). A `RemoteWorker` counts its start (when the gateway adds it) as its first report, so it is `available` right after registering. A stop always ends in `stopped`, also when its task fails (the error is rethrown), so the service can be started again. A failed start stops the dependencies the service already started (`LocalProxy`, `LocalGateway`, `LocalWorker`) and rethrows the start error, because the service ends `stopped` and its `stop()` would do nothing. A service that stops several dependencies (`LocalProxy`, `LocalGateway`, `LocalWorker`) stops all of them and rethrows the first failure; only the start rollback ignores stop failures, so the start error is the one rethrown.

#### Serialization

The `LocalWorker` handles serialization via the `HeaderKeys.JITAR_DATA_ENCODING` header (`x-jitar-data-encoding`) with the value `DataEncodings.SERIALIZED` (`serialized`), both in `src/worker/definitions/`. Incoming requests with this header are deserialized before execution (and their response is serialized); the header is removed before execution. Outgoing (remote) requests always set it, and their response is deserialized.

### Decisions

- **Uniform dual interface via the Proxy**: Wrapping every service in a `LocalProxy` keeps server construction simple and uniform — every server exposes the same dual interface regardless of whether it actually provides or runs anything.
- **Dummy fallbacks over optional services**: `DummyProvider`/`DummyRunner` fill unused roles so `run()`/`provide()` are always available.
- **Time-based degradation for remote workers**: `ReportedStateManager` derives state from the time since the last report instead of requiring explicit stop messages.
- **Registration counts as the first report**: a worker only registers once it is ready, so the gateway routes to it right away instead of waiting for its first scheduled report (one report interval, 5 s by default).
- **Trust keys**: `LocalGateway` rejects adding, reporting and removing workers with a missing or mismatched trust key (when it has one); `LocalWorker` sends its trust key with each of these calls and rejects untrusted requests to non-public procedures.
- **Optional gateway trust key**: A gateway without a trust key accepts every worker registration, report and removal. This is deliberate, so local and example setups work without one. Keep the key optional and don't add a check that rejects or warns about a missing key; the runtime docs (`documentation/docs/fundamentals/runtime-services.md` → Gateway) tell users not to expose such a gateway.
- **Optional worker trust key**: A `LocalWorker` without a trust key trusts every request, so its protected procedures are as open as public ones (both keys are `undefined`). This is deliberate, for the same reason as the gateway; keep it and don't make it fail closed. The segmentation docs (`documentation/docs/deploy/segmentation.md` → Access protection) tell users to configure a key on workers with protected procedures, and a `LocalWorker` test pins the behavior.
- **Round-robin balancing**: `WorkerBalancer` cycles through available workers only.
- **Raw lifecycle errors**: Services deliberately rethrow the raw error of a failed `start` / `stop`, as an exception to the `implementation` skill's `Starting<Component>Failed` / `Stopping<Component>Failed` rule. Services are nested (the runtime wraps each service in a `LocalProxy`, a `LocalWorker` holds a `RemoteGateway`), so a wrapper per service adds one generic line per level to the logged cause chain and makes failures harder to read. `@jitar/runtime` wraps the error once in `StartingServerFailed` / `StoppingServerFailed` (or the client equivalents). Don't add wrapper errors to `StateManager` or the services.

## Coding Conventions

- **Private fields**: Use the `#` prefix for all private class fields and methods (enforced by TypeScript).
- **Configuration objects**: Constructors accept a single configuration object with a `Configuration` type, not individual parameters (utility classes such as `RequestPool`, `WorkerManager`, `ReportedStateManager`, and `RemoteWorkerBuilder` take plain parameters).
- **Interface-first**: Interfaces are defined in their own `.ts` files (e.g., `Worker.ts`, `Gateway.ts`), implementations follow in separate files (e.g., `LocalWorker.ts`).
- **Error classes**: Extend base error types from `@jitar/errors` (e.g., `ServerError`, `Unauthorized`). Package-specific errors live in `src/<domain>/errors/`.
- **State management**: All services except the dummies embed a `StateManager` (or `ReportedStateManager` for remote workers) and delegate lifecycle methods through it.
- **`eslint-disable-next-line`**: Only used for `@typescript-eslint/no-unused-vars` on unused parameters in interface implementations (e.g., `DummyProvider`, `DummyRunner`, `RemoteGateway`). `Repository.ts` additionally uses a file-level `eslint-disable` for `@typescript-eslint/no-empty-object-type`.

## Testing

- **Framework**: Vitest with v8 coverage provider.
- **Commands**:
  - `npm run test` — run all tests.
  - `npm run test-coverage` — run with coverage.
- **Test structure**: Tests mirror source directories (`test/common/`, `test/dummy/`, `test/gateway/`, `test/proxy/`, `test/repository/`, `test/worker/`), including the error classes with a getter (`test/common/errors/`, `test/gateway/errors/`). Fixtures are organized in `test/<domain>/fixtures/` with an `index.ts` re-exporting all fixtures.
- **Shared fixtures**: `test/fixtures/` holds the test doubles and values used by several domains: `TestRemote` (records the calls it gets; `fail*` options make a call throw `ServerError`), `TestRemoteBuilder`, `TestHealthManager` (fixed health; `failStart` / `failCheck` / `failStop` options), `TestScheduleManager` (its tasks never run on their own; tests call `lastTask.execute()`), the module importer and `VALUES`. Domain fixtures import them from `'../../fixtures'`, and domain indexes re-export what the specs need.
- **Lifecycle failures**: every service has a start-failure and a stop-failure test (it rethrows and ends `stopped`), using the failing options of the test doubles. The dummies are the exception, because their `start` / `stop` can't fail.
- **Fixture pattern**: Create pre-configured instances exported as named constants (e.g., `LOCAL_WORKERS.PUBLIC`, `LOCAL_GATEWAYS.PROTECTED`). Services keep state, so give each lifecycle scenario (starting, stopping, registering) its own instance, and its own remote or schedule manager when the test inspects it. A stopped `ExecutionManager` loses its segments, so every `LocalWorker` fixture has its own.

## Constraints and Important Considerations

- **Do not change the package to public.** It is intentionally private.
- **Do not modify the root `tsconfig.json`** from this package — it extends the monorepo root.
- **Browser-safe source**: `jitar/client` reaches this package through `@jitar/runtime` (`LocalWorker`, `RemoteGateway`, `RequestPool`), so `src/` must not import Node.js modules (`node:*`). Use web APIs that Node.js also offers, such as `globalThis.crypto` (see `IdGenerator`).
- **Trust key validation**: `LocalGateway` checks the trust key on `addWorker` (the worker's key), `reportWorker` and `removeWorker` (the optional `trustKey` argument), and throws `InvalidTrustKey` when it has a key and the given one is missing or different. The check comes before the worker lookup, so an untrusted caller can't probe for worker ids. `LocalWorker` rejects untrusted requests to non-public procedures; it reads and sends the trust key in the `HeaderKeys.JITAR_TRUST_KEY` request header (`src/worker/definitions/HeaderKeys.ts`, exported so the runtime and http use the same name). Both throw `Unauthorized`-derived errors. Both compare keys with `TrustKeyComparer` (`src/common/utils/`), which checks every character instead of stopping at the first difference, so the code doesn't reveal how much of a guessed key is right. It is not guaranteed to be constant-time, because the JavaScript engine can still optimize it into data-dependent timing; this remaining risk is accepted. Don't go back to `!==` or `===`, and don't use `node:crypto`'s `timingSafeEqual`: `LocalWorker` is part of the browser bundle.
- **Worker lifecycle**: Workers are assigned UUIDs by `WorkerManager` via `IdGenerator`. They are removed when their state degrades to `STOPPED` during monitoring.
- **Re-registration**: The gateway forgets a worker id when it restarts or its monitor removes the worker. `UnknownWorker` is a `NotFound` (404), so a `LocalWorker` whose report fails with `NotFound` registers again, takes the new id and reports its state with it. Other report errors are rethrown (and logged by the scheduled task).
- **Worker stop**: `LocalWorker.stop()` removes itself from the gateway best-effort (the gateway is often gone already, and otherwise its monitor drops the worker), then stops the gateway, health manager and execution manager with `Promise.allSettled` and rethrows the first failure.
- **Round-robin balancing**: `WorkerBalancer` filters to available workers only, cycling through them. When no workers are available, it throws `NoWorkerAvailable`.
- **Serialization headers**: The data-encoding header (`HeaderKeys.JITAR_DATA_ENCODING`, values in `DataEncodings`) is managed by `LocalWorker`; `DataEncodings` is not exported, because no other package sets or reads the header. Do not modify this without understanding the serialization contract.
- **Avoid adding new top-level exports** without updating `src/index.ts` and considering whether the type should be public.

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build the package (`tsc -p tsconfig.json`), outputs to `dist/` |
| `npm run lint` | Lint the package using root `eslint.config.mjs` (Allman brace style, semicolons, custom `jitar` plugin rules) |
| `npm run test` | Run all tests (`vitest run`) |
| `npm run test-coverage` | Run tests with coverage report |
| `npm run clean` | Remove `dist/` directory |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
