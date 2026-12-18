# @jitar/runtime

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information. Diagrams of the structure, pipelines and flows are in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## Purpose

This package provides the client and server runtimes for Jitar. The `Client` runs procedures from within a (browser or remote) application, connecting to a Jitar server through a remote gateway. The `Server` hosts a configured service (gateway, worker, repository, proxy, or standalone) and exposes transport-agnostic operations (run, provide, health, worker management) that transport layers such as `@jitar/http` map onto routes. Builders (`ClientBuilder`, `ServerBuilder`) assemble both runtimes from configuration. The package is private (`"private": true`).

## Exports

All exports come from `src/index.ts`, organized by category (definitions, client, server).

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `LifecycleStates` | const | Lifecycle states of `Client` and `Server`: `CREATED`, `STARTING`, `STARTED`, `STOPPING`, `STOPPED` (lowercase values) |
| `LifecycleState` | type | Union type of the lifecycle state values |
| `Client` | class | Client runtime class |
| `ClientBuilder` | class | Builds a `Client` from a `RemoteBuilder` and client configuration |
| `ContentTypes` | const | Content types of a `ServerResponse`: `NULL`, `UNDEFINED`, `BOOLEAN`, `NUMBER` (`application/<kind>`), `JSON` (`application/json`), `TEXT` (`text/plain`) |
| `AddWorkerRequest` | type | Worker registration request type |
| `ServerResponse` | type | Response of every `Server` operation: `{ result, contentType, headers, status }` |
| `Server` | class | Server runtime class |
| `ServerBuilder` | class | Builds a `Server` from a `ServiceConfiguration` |

### Not exported

These members are internal to the package. Don't import them from outside `src/`, and keep them out of `src/index.ts` unless another package needs them.

| Member | Kind | Why internal |
|---|---|---|
| `Runtime` | abstract class | Base of `Client` and `Server`; only reached through them |
| `RunnerMiddleware` | class | Added to the middleware chain by `Client` and `Server` during set up |
| `ExecutionClassResolver` | class | Wired into the serializer by the builders |
| `jitarSegment` | const | Added to the execution managers by the builders |
| `ResourceManager` | class | Built by `ServerBuilder` from the `setUp` / `tearDown` configuration |
| `ContentType` | type | Derived type of `ContentTypes`, only used inside `Server`. `ServerResponse.contentType` stays a `string`, because a provided file can have any MIME type |
| `RunRequest`, `ProvideRequest`, `ReportWorkerRequest`, `RemoveWorkerRequest` | types | Parameters of the `Server` operations; transport layers pass matching object literals |
| All error classes (see [Error Handling](#error-handling)) | classes | Callers see `Server` errors as a message and status code in the `ServerResponse`; lifecycle and build errors are only caught generically |

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/configuration` | `ServiceConfiguration` and the per-service configuration types |
| `@jitar/errors` | `ServiceUnavailable` and `BadRequest` as bases of the operation errors, all error classes for the `jitarSegment` |
| `@jitar/execution` | `ExecutionManager`, `ErrorConverter` (status code mapping), `Segment`, `Request`, `Response`, `Runner`, `RunModes`, `StatusCodes`, `Version`, `VersionParser`, execution error classes |
| `@jitar/health` | `HealthManager` |
| `@jitar/logging` | `Logger`, `LogLevel`, `LogLevels` |
| `@jitar/middleware` | `Middleware`, `MiddlewareManager`, `NextHandler` |
| `@jitar/scheduling` | `ScheduleManager` |
| `@jitar/serialization` | `Serializer`, `SerializerBuilder`, `ClassResolver` |
| `@jitar/services` | `HeaderKeys` (trust key header), local and remote services (`LocalProxy`, `LocalWorker`, `LocalGateway`, `LocalRepository`, `RemoteGateway`, `RemoteRepository`), `RemoteBuilder`, `RemoteWorkerBuilder`, `RequestPool`, `WorkerManager`, `DummyProvider`, `DummyRunner`, `States` |
| `@jitar/sourcing` | `SourcingManager`, `RemoteSourcingManager`, `File` |

## Package structure

```
src/
├── client/
│   ├── errors/                     ← Client lifecycle errors
│   ├── Client.ts                   ← Client runtime (LocalWorker + middleware)
│   └── ClientBuilder.ts            ← Builds a Client (and its LocalWorker + RemoteGateway) from a RemoteBuilder
├── server/
│   ├── definitions/                ← ContentTypes
│   ├── errors/                     ← Server build, lifecycle and operation errors
│   ├── types/                      ← Request types and ServerResponse
│   ├── ResourceManager.ts          ← Runs setUp / tearDown scripts
│   ├── Server.ts                   ← Server runtime (LocalProxy + middleware + resources)
│   └── ServerBuilder.ts            ← Builds a Server from a ServiceConfiguration
├── definitions/                    ← LifecycleStates (shared by Client and Server)
├── errors/                         ← RuntimeAlreadyRegistered
├── ExecutionClassResolver.ts       ← ClassResolver backed by an ExecutionManager
├── RunnerMiddleware.ts             ← Middleware delegating to a Runner (last link of the chain)
├── Runtime.ts                      ← Abstract base class for Client and Server
├── jitarSegment.ts                 ← Pre-registered '@jitar' segment with the general and execution errors
└── index.ts                        ← Public API re-exports
```

`client/` and `server/` only depend on the root of `src/`, never on each other.

## Architecture

### Runtime

`Client` and `Server` extend the abstract `Runtime`, which:

- Registers the globals `__run` and `ProcedureNotAccessible`, used by the generated remote implementations. The constructor throws `RuntimeAlreadyRegistered` when `__run` is already set.
- Leaves `getTrustKey()` and `runInternal(request)` to the subclasses.
- Turns a `__run` call into a `Request` (copying the headers of the source request and adding `HeaderKeys.JITAR_TRUST_KEY` when there is a trust key), runs it with `runInternal`, and throws the result of a non-OK response.

### Client

- Wraps a `LocalWorker` (connected to a `RemoteGateway`), a `MiddlewareManager` and the `ScheduleManager` (built by the `ClientBuilder`); has no trust key.
- `start()` starts the worker and middleware concurrently, then adds a `RunnerMiddleware`, starts the schedule manager and starts the `RequestPool`. When one start fails, it waits for the other, stops both (failures ignored, there is no logger) and rethrows the original error. `stop()` stops the pool and the schedule manager, then the middleware and worker concurrently.
- `run()` goes through the middleware chain; `runInternal()` goes through the `RequestPool`, which calls `run()`, so client middleware also applies to internal (`__run`) calls.

### ClientBuilder

`build({ remoteUrl, middleware?, segments?, logLevel? })` is synchronous and sources everything from the remote server through a `RemoteSourcingManager`. Middleware and segments are passed as objects (bundled by the application), and `jitarSegment` is always added. The log level defaults to `LogLevels.WARN`.

### Server

- Wraps a `LocalProxy` (provider + runner), a `MiddlewareManager`, a `ResourceManager`, the `ScheduleManager` (built by the `ServerBuilder`) and a `RemoteWorkerBuilder`; the trust key comes from the proxy.
- `start()` runs the setUp scripts, then starts the middleware and proxy concurrently, adds a `RunnerMiddleware` and starts the schedule manager last, so scheduled tasks only run once everything is started. When the middleware or proxy start fails, it waits for both, stops them and runs the tearDown scripts (best effort, failures logged as warnings), then throws `StartingServerFailed` with the original error as cause. When a setUp script fails, nothing is rolled back. `stop()` stops the schedule manager first (waiting up to its `stopTimeout`, 5 s by default, for running tasks; a task still running after that keeps running while shutdown proceeds), then the middleware and proxy concurrently, then runs the tearDown scripts. Start-up logs the url and, for a `LocalWorker` runner, the RPC procedure names.
- The operations map onto the transport routes (see `HttpServer` in `@jitar/http`): `getHealth()` (`/health`), `isHealthy()` (`/health/status`), `run(RunRequest)` (`/rpc/*procedure`), `addWorker()` (`POST /workers`), `reportWorker()` (`POST /workers/:id/report`), `removeWorker()` (`DELETE /workers/:id`) and `provide(ProvideRequest)` (`GET /:filename`).
- Every operation responds `ServerNotStarted` (503) unless the server is `started`, because before start (and after stop) the middleware chain has no runner and requests would seem to succeed. `runInternal()` is not guarded: only procedures on a started server use it.
- `run()` validates the FQN, parses the version (`Version.DEFAULT` when missing) and lowercases the header names before running through the middleware. `runInternal()` runs directly on the proxy.
- The worker operations require the runner to be a `LocalGateway` (`LocalGatewayNotAvailable` otherwise) and pass the request's trust key on; a gateway with a trust key answers a missing or wrong key with `InvalidTrustKey` (401).
- Operation errors are never thrown: they are logged as `<description> (<error message>)` at `error` level (`warn` for `provide`) and returned with the status code of the `ErrorConverter` of `@jitar/execution`, the same mapping the execution manager and `HttpRemote` use.
- A failing procedure doesn't throw either: its error is the result of a non-OK response. `run()` logs `Ran request: <fqn>` at `info` level for an OK response, and `Failed run request: <fqn> (<reason>)` otherwise: at `debug` level for a client error (status below 500, an expected outcome like `NotFound`), and at `error` level with the stack on the next lines for a server error. Error stacks are never serialized (`@jitar/serialization`), so this log is the only place the stack of a procedure error ends up. Known limitation: for a request with the `serialized` data encoding (calls from other Jitar runtimes and clients), the `LocalWorker` has already serialized the result, so the reason is `status <code>` and there is no stack.
- The `contentType` is derived from the result value with `ContentTypes`; a provided file keeps its own type. Error results are reduced to their message.

### ServerBuilder

The constructor takes a `RemoteBuilder`; `build(configuration, url, sourcingManager, logLevel?)` is async (repositories resolve asset globs, optionally on a fork to the `assetRoot`).

- The `sourcingManager` is passed per build, because it depends on the runtime configuration (the CLI creates a `LocalSourcingManager` for its `target`), while the builder itself is created before that configuration is read (the CLI receives it in the constructor of its `start` command).

- The `url` is the address other services use to reach this server (for example a worker registering at its gateway). It is passed in, not read from the configuration: building it is the job of the transport host (the CLI builds `http://<host>:<port>` from the `http` section), so the runtime stays transport-agnostic.

- First checks that at most one service type is configured (`MultipleServicesConfigured` otherwise, naming the types). No match throws `NoServiceConfigured`.
- Every service type becomes a `LocalProxy`, with `DummyProvider` / `DummyRunner` for the unused role:

| Service | Provider | Runner |
|---|---|---|
| gateway | `DummyProvider` | `LocalGateway` (with a `WorkerManager`) |
| worker | `DummyProvider` | `LocalWorker` (registers at the optional remote gateway) |
| repository | `LocalRepository` | `DummyRunner` |
| proxy | `RemoteRepository` | `RemoteGateway` |
| standalone | `LocalRepository` | `LocalWorker` |

- Worker-based services get an `ExecutionManager` loading `./<name>.segment.js` per segment name, plus `jitarSegment`, and a `Serializer` with an `ExecutionClassResolver`.
- setUp, tearDown, middleware and health check filenames get a `.js` extension when missing.
- The logger uses the `Logger` default level when no `logLevel` is given.

### ResourceManager

Imports the setUp scripts on `start()` and the tearDown scripts on `stop()` through the `SourcingManager`, concurrently (`Promise.all`, no defined order).

### Decisions

- **Globals for remote implementations**: `__run` and `ProcedureNotAccessible` are set on `globalThis` so remote implementations can be bundled separately from Jitar.
- **One runtime per process**: `@jitar/cli` builds one `Server`, and a browser application builds one `Client`. A second runtime throws `RuntimeAlreadyRegistered` instead of silently taking over the remote calls of the first. The globals are never released, not even on stop, so a stopped (or never started) runtime can't be replaced. Releasing them on stop was considered and rejected, because there is no use case for replacing a runtime yet.
- **Middleware only on external server requests**: `Server.run()` goes through the `MiddlewareManager`; `Server.runInternal()` (used by `__run`) bypasses it.
- **Transport-agnostic server**: `Server` returns plain `ServerResponse` objects; HTTP specifics live in `@jitar/http`.
- **Builders assemble everything**: `Client` and `Server` receive fully built dependencies; all wiring lives in `ClientBuilder` / `ServerBuilder`.
- **Roll back a failed start**: a failed `start()` stops what did start, so a process that exits after a failed start-up doesn't leave resources open. The tearDown scripts only run when all setUp scripts succeeded, because it's unknown what a failing setUp script did. A proxy (or worker) whose own start failed already counts as stopped in `@jitar/services`, so the roll back can't clean up inside it.
- **Set up and tear down scripts run in parallel**, in no defined order. Scripts that must run in order are grouped into one script by the application (documented in `documentation/docs/develop/setup-and-teardown.md`). Running them sequentially was considered and rejected.
- **One-shot lifecycle**: `start()` and `stop()` are called once, at the start and end of the process (`@jitar/cli` through `HttpServer`) or of the application that uses the client. `stop()` is a clean-up, not a pause: the managers clear everything they hold, including what the builders added (configured segments, `jitarSegment`, configured middleware), and a next `start()` would only reload what comes from files. So a stopped runtime can't be restarted; see [Lifecycle state](#lifecycle-state).

### Lifecycle state

`Client` and `Server` track their state with `LifecycleStates` (`created` → `starting` → `started` → `stopping` → `stopped`), exposed through the `state` getter. They don't use the `States` of `@jitar/services`, which describe availability.

- `start()` only runs from `created`. In `starting` or `started` it does nothing; in `stopped` it throws `ClientRestartNotSupported` / `ServerRestartNotSupported`.
- `stop()` only runs from `started`; otherwise it does nothing.
- A failed start or stop ends in `stopped`: the roll back (or the partial tear down) already cleared what the builder configured, so retrying would be the unsupported restart.

## Coding Conventions

The rules of [`CODING_STANDARDS.md`](../../CODING_STANDARDS.md) apply. In this package:

- **Import ordering** — `@jitar/*` packages first, then local files (`../` before `./`), each block sorted alphabetically. Use the inline `type` modifier when a module provides both values and types (`import LifecycleStates, { type LifecycleState } from ...`).
- **Error classes** — errors returned by the `Server` operations extend the matching `@jitar/errors` base, so they map to the right status code. Build and lifecycle errors extend `Error`, and wrapping errors pass `{ cause }`.

## Error Handling

| Error | Base | When |
|---|---|---|
| `StartingClientFailed` / `StartingServerFailed` | `Error` | `start()` fails (wraps the error as `cause`) |
| `StoppingClientFailed` / `StoppingServerFailed` | `Error` | `stop()` fails (wraps the error as `cause`) |
| `ClientRestartNotSupported` / `ServerRestartNotSupported` | `Error` | `start()` is called after the runtime was stopped |
| `RuntimeAlreadyRegistered` | `Error` | A `Client` or `Server` is constructed while another runtime has registered the globals, also after that one stopped (thrown by the builders) |
| `NoServiceConfigured` | `Error` | `ServerBuilder` can't match any service type |
| `MultipleServicesConfigured` | `Error` | `ServerBuilder` gets more than one service type (the message names them) |
| `ServerNotStarted` | `ServiceUnavailable` (503) | A `Server` operation is called while the server is not started |
| `MissingProcedureName` | `BadRequest` (400) | A run request has an empty procedure name |
| `InvalidProcedureName` | `BadRequest` (400) | A run request's procedure name contains `..` |
| `InvalidWorkerState` | `BadRequest` (400) | A worker report has a state that isn't one of the `States` of `@jitar/services` |
| `LocalGatewayNotAvailable` | `BadRequest` (400) | A worker operation is called on a server whose runner isn't a `LocalGateway` |

The errors with a status code are returned in the `ServerResponse`, not thrown.

## Testing

Tests use Vitest and follow the `write-test` skill. The `test/` folder mirrors `src/`:

- `test/` — `Runtime`, `ExecutionClassResolver`, `RunnerMiddleware` and `jitarSegment`. The shared fixtures in `test/fixtures/` hold the test doubles used by all folders: `MemorySourcingManager` (records imports and forks, serves modules from `MODULES` and globs / files from `ASSETS`), `TestRemote` / `TestRemoteBuilder` (accepts worker registration and removal, so a worker can register at a remote gateway), `TestMiddleware` (marks responses with an `x-middleware` header), a `MemoryWriter` from `@jitar/logging` (`WRITERS.MEMORY`, records log messages) and a `TestRuntime`. `globals.fixture.ts` reads the globals (`GLOBALS`) and resets them (`resetGlobals()`).
- `test/client/` — `Client` and `ClientBuilder`.
- `test/server/` — `Server`, `ServerBuilder` and `ResourceManager`. The request inputs are fixtures (`RUN_REQUESTS`, `ADD_WORKER_REQUESTS`, `REPORT_WORKER_REQUESTS`, `REMOVE_WORKER_REQUESTS`); only requests for a worker that a test added are created in the test, because the gateway assigns the id. `TestProvider` maps special filenames to errors to cover the status code mapping, and can fail on start to cover the roll back. `MIDDLEWARES.MEMORY` records the last request and is cleared before each worker server test. The logging servers log at `debug` level into `WRITERS.MEMORY`, so the run logging can be checked per level; the `failing` procedure (a plain `Error`) and the `teapot` procedure (a client error) cover the failure logs, and `RUN_REQUESTS.FAILING_SERIALIZED` the `serialized` data encoding. Scenarios that assert imports (`START_ROLLBACK`, `SET_UP_FAILING`) use their own `MemorySourcingManager`.

Because a runtime never releases the globals, the `RUNTIMES`, `CLIENTS` and `SERVERS` fixtures are factories: each test (or group, through `beforeAll` / `afterAll`) builds the runtime it needs, stops it if it was started, and calls `resetGlobals()` afterwards, so the next test can build one. The `Server` operations are grouped per server variant (worker, gateway, protected gateway, logging worker, health failing). Most groups share one started server (`useStartedServer`); the gateway groups get a new server per test (`useStartedServer(create, true)`), because added workers would otherwise carry over between tests.

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build with tsc |
| `npm run test` | Run tests with Vitest |
| `npm run test-coverage` | Run tests with v8 coverage |
| `npm run lint` | Lint with ESLint |
| `npm run clean` | Remove `dist/` directory |
