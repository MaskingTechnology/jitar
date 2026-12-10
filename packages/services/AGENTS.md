# @jitar/services

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific rules. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the structure, service model, server compositions, flows, state machine and error table.

## Purpose

The service layer of the Jitar runtime: runners (`Worker`, `Gateway`), providers (`Repository`), the hybrid `LocalProxy`, and the `DummyProvider` / `DummyRunner` fallbacks that fill unused roles. Each role has a `Local*` and a `Remote*` variant. The package is **private**; it is consumed by `@jitar/runtime` and `@jitar/http`.

## Exports

| Exported Symbol       | Type      | Description |
|-----------------------|-----------|-------------|
| `Remote`              | interface | Network abstraction: connect/disconnect, run, provide, worker management, health |
| `RemoteBuilder`       | interface | Builds a `Remote` for a URL |
| `RequestPool`         | class     | `Runner` that queues requests and limits concurrency (default size 20, `InvalidPoolSize` below 1). Requests wait for the first `start()`; `stop()` cancels the queue and later requests with `RequestCancelled` until it starts again |
| `States`              | object    | Service states (`starting`, `available`, `unavailable`, `stopping`, `stopped`) |
| `State`               | type      | Union of the `States` values |
| `DummyProvider`       | class     | No-op `ProviderService` |
| `DummyRunner`         | class     | No-op `RunnerService` |
| `LocalGateway`        | class     | Gateway managing local workers |
| `RemoteGateway`       | class     | Gateway delegating to a remote |
| `WorkerManager`       | class     | Worker registry with procedure routing and monitoring |
| `LocalProxy`          | class     | Combines a `ProviderService` and a `RunnerService` |
| `LocalRepository`     | class     | Serves files from a `SourcingManager` |
| `RemoteRepository`    | class     | Proxies file requests to a remote |
| `HeaderKeys`          | object    | `JITAR_DATA_ENCODING` (`x-jitar-data-encoding`), `JITAR_TRUST_KEY` (`x-jitar-trust-key`); the trust key header is also used by `@jitar/runtime` and `@jitar/http` |
| `LocalWorker`         | class     | Executes procedures via `ExecutionManager`, optionally registers at a gateway |
| `RemoteWorkerBuilder` | class     | Builds `RemoteWorker` instances from a `RemoteBuilder` |
| `RunnerService`       | interface | `Runner` + `Service` with procedure management |
| `ProviderService`     | interface | `Service` with `provide(filename)` |

**Not exported**: error classes, `IdGenerator`, `TrustKeyComparer`, `StateManager`, `ReportedStateManager`, `WorkerBalancer`, `RemoteWorker` (built through `RemoteWorkerBuilder`), the `Service`, `Gateway`, `Worker` and `Repository` interfaces, `PoolStates` (internal to `RequestPool`), `DataEncodings` (no other package sets or reads the encoding header).

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/errors` | Base error classes (`ServerError`, `NotFound`, `Unauthorized`, `NotImplemented`) |
| `@jitar/execution` | `Request`, `Response`, `Runner`, `ExecutionManager`, `Implementation`, `ProcedureNotFound` |
| `@jitar/health` | `HealthManager` |
| `@jitar/scheduling` | `ScheduleManager` for the worker report and gateway monitor tasks (created by name when they need to run, removed when they stop) |
| `@jitar/serialization` | `Serializer` for request/response data |
| `@jitar/sourcing` | `File`, `SourcingManager`, `FileNotFound` |

## Decisions and constraints

Keep these behaviors; they are deliberate.

- **Browser-safe source**: `jitar/client` bundles `LocalWorker`, `RemoteGateway` and `RequestPool`, so `src/` must not import `node:*`. Use web APIs Node.js also offers, such as `globalThis.crypto` (see `IdGenerator`).
- **Raw lifecycle errors**: services rethrow the raw error of a failed `start` / `stop`, an exception to the `implementation` skill's `Starting<Component>Failed` / `Stopping<Component>Failed` rule. Services are nested, so per-service wrappers would add a generic line per level to the cause chain; `@jitar/runtime` wraps once (`StartingServerFailed` / `StoppingServerFailed` or the client equivalents). Don't add wrapper errors to `StateManager` or the services.
- **Lifecycle outcome**: a stop always ends `stopped`, also when its task fails (error rethrown), so the service can restart. A failed start of `LocalProxy`, `LocalGateway` or `LocalWorker` stops the dependencies it already started, ignores those stop failures and rethrows the start error (its own `stop()` would do nothing). Stopping several dependencies stops all of them (`Promise.allSettled`) and rethrows the first failure.
- **Optional gateway trust key**: without a key, `LocalGateway` accepts every worker registration, report and removal, so local and example setups work. Don't add a check or warning for a missing key; `documentation/docs/fundamentals/runtime-services.md` (Gateway) tells users not to expose such a gateway.
- **Optional worker trust key**: without a key, `LocalWorker` trusts every request, so protected procedures are as open as public ones. Don't make it fail closed; `documentation/docs/deploy/segmentation.md` (Access protection) covers it, and a `LocalWorker` test pins the behavior.
- **Trust key checks**: `LocalGateway` checks the key on `addWorker` (the worker's key), `reportWorker` and `removeWorker` (optional `trustKey` argument) **before** the worker lookup, so untrusted callers can't probe worker ids. `LocalWorker` reads and sends the key in the `HeaderKeys.JITAR_TRUST_KEY` header. Both compare with `TrustKeyComparer` (no early exit; not guaranteed constant-time, an accepted risk). Don't go back to `===` / `!==` and don't use `node:crypto`'s `timingSafeEqual`.
- **Registration counts as the first report**: a worker registers only when ready, so the gateway routes to it right away instead of waiting one report interval (5 s by default). `ReportedStateManager` thresholds (6 s unavailable, 18 s stopped) are configurable via its constructor and `RemoteWorkerBuilder`.
- **Re-registration**: `UnknownWorker` is a `NotFound` (404); a `LocalWorker` whose report fails with `NotFound` registers again and reports with the new id. Other report errors are rethrown (and logged by the scheduled task).
- **Serialization contract**: only `LocalWorker` handles the data-encoding header (value `DataEncodings.SERIALIZED`): incoming flagged requests are deserialized (and their response serialized) and the header is removed before execution; outgoing requests always set it. Because the worker sits behind the server middleware chain, that middleware sees serialized values (see the runtime `AGENTS.md`). Planned (ARC-03 in `packages/serialization/REVIEW_RESULTS.md`): move all (de)serialization out of the worker into middleware, for external and internal requests, once internal requests have middleware. Don't change this without understanding both sides.
- **Do not make the package public.**

## Coding conventions

- Service constructors take a single `Configuration` object; the helpers `RequestPool`, `WorkerManager`, `ReportedStateManager` and `RemoteWorkerBuilder` take plain parameters.
- `Repository.ts` has a file-level `eslint-disable` for `@typescript-eslint/no-empty-object-type` (the interface adds no members), besides the standard `no-unused-vars` exceptions.

## Testing

- `test/` mirrors `src/`, including the error classes with a getter (`test/common/errors/`, `test/gateway/errors/`). Run with `npm run test` or `npm run test-coverage`.
- **Shared fixtures** in `test/fixtures/`: `TestRemote` (records calls; `fail*` options throw `ServerError`), `TestRemoteBuilder`, `TestHealthManager` (fixed health; `failStart` / `failCheck` / `failStop`), `TestScheduleManager` (tasks never run on their own; call `lastTask.execute()`, check `lastTask.started` or `hasTask`), the module importer, and the stateless values `VALUES`, `REQUESTS`, `RESPONSES` (expected responses of the echoing runners and the test remote), `FILES` and `HEALTH_CHECKS` (the health the test doubles report). Domain fixtures import them from `'../../fixtures'`; domain indexes re-export what the specs need. Don't redefine these per domain.
- **Delegation**: for a member that only forwards to a dependency (e.g. `LocalGateway.getWorker` to `WorkerManager`, `LocalProxy.provide` to its provider), test that it forwards; the dependency's own spec covers its negative cases.
- **Lifecycle failures**: every service except the dummies has a start-failure and a stop-failure test (rethrows, ends `stopped`), using the failing options of the test doubles.
- **Fixture instances**: services keep state, so give each lifecycle scenario (starting, stopping, registering) its own instance (e.g. `LOCAL_WORKERS.PUBLIC`, `LOCAL_GATEWAYS.PROTECTED`), plus its own remote or schedule manager when the test inspects it. A stopped `ExecutionManager` loses its segments, so every `LocalWorker` fixture has its own.
