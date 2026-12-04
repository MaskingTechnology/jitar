# @jitar/runtime

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information.

## Purpose

This package provides the client and server runtimes for Jitar. The `Client` runs procedures from within a (browser or remote) application, connecting to a Jitar server through a remote gateway. The `Server` hosts a configured service (gateway, worker, repository, proxy, or standalone) and exposes transport-agnostic operations (run, provide, health, worker management) that transport layers such as `@jitar/http` map onto routes. Builders (`ClientBuilder`, `ServerBuilder`) assemble both runtimes from configuration. The package is private (`"private": true`).

## Exports

All exports come from `src/index.ts` (single entry point), organized by category (definitions, client, server).

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `LifecycleStates` | const | Lifecycle state constants of `Client` and `Server` (`CREATED`, `STARTING`, `STARTED`, `STOPPING`, `STOPPED`) |
| `LifecycleState` | type | Union type of the lifecycle state values |
| `Client` | class | Client runtime class |
| `ClientBuilder` | class | Builds a `Client` from a `RemoteBuilder` and client configuration |
| `ContentTypes` | const | Content type constants |
| `AddWorkerRequest` | type | Worker registration request type |
| `ServerResponse` | type | Server response type |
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
| `ContentType` | type | Derived type of `ContentTypes`, only used inside `Server` |
| `RunRequest`, `ProvideRequest`, `ReportWorkerRequest`, `RemoveWorkerRequest` | types | Parameters of the `Server` operations; transport layers pass matching object literals |
| All error classes (see [Error Handling](#error-handling)) | classes | Callers see `Server` errors as a message and status code in the `ServerResponse`; lifecycle and build errors are only caught generically |

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/configuration` | `ServiceConfiguration`, `GatewayConfiguration`, `WorkerConfiguration`, `RepositoryConfiguration`, `ProxyConfiguration`, `StandaloneConfiguration` |
| `@jitar/errors` | `ServiceUnavailable` as base of `ServerNotStarted`; `BadRequest` as base of `MissingProcedureName`, `InvalidProcedureName`, `InvalidWorkerState` and `LocalGatewayNotAvailable` |
| `@jitar/execution` | `ExecutionManager`, `ErrorConverter` (status code mapping), `Segment`, `Class`, `Request`, `Response`, `Runner`, `RunModes`, `RunMode`, `StatusCodes`, `Version`, `VersionParser`, execution error classes |
| `@jitar/health` | `HealthManager` |
| `@jitar/logging` | `Logger`, `LogLevel`, `LogLevels` |
| `@jitar/middleware` | `Middleware`, `MiddlewareManager`, `NextHandler` |
| `@jitar/scheduling` | `ScheduleManager` |
| `@jitar/serialization` | `Serializer`, `SerializerBuilder`, `ClassResolver` |
| `@jitar/services` | `HeaderKeys` (trust key header), `LocalWorker`, `LocalGateway`, `LocalRepository`, `LocalProxy`, `RemoteGateway`, `RemoteRepository`, `RemoteBuilder`, `RemoteWorkerBuilder`, `Remote`, `RequestPool`, `WorkerManager`, `DummyProvider`, `DummyRunner`, `State`, `States` |
| `@jitar/sourcing` | `SourcingManager`, `RemoteSourcingManager`, `File` |

## Package structure

```
src/
├── client/
│   ├── errors/                     ← StartingClientFailed, StoppingClientFailed, ClientRestartNotSupported
│   ├── Client.ts                   ← Client runtime (LocalWorker + middleware)
│   └── ClientBuilder.ts            ← Builds a Client (and its LocalWorker + RemoteGateway) from a RemoteBuilder
├── server/
│   ├── definitions/                ← ContentTypes
│   ├── errors/                     ← StartingServerFailed, StoppingServerFailed, ServerRestartNotSupported, ServerNotStarted, NoServiceConfigured, MultipleServicesConfigured, MissingProcedureName, InvalidProcedureName, InvalidWorkerState, LocalGatewayNotAvailable
│   ├── types/                      ← Request/response types (RunRequest, AddWorkerRequest, ..., ServerResponse)
│   ├── ResourceManager.ts          ← Runs setUp / tearDown scripts
│   ├── Server.ts                   ← Server runtime (LocalProxy + middleware + resources)
│   └── ServerBuilder.ts            ← Builds a Server from a ServiceConfiguration
├── definitions/                    ← LifecycleStates (shared by Client and Server)
├── errors/                         ← RuntimeAlreadyRegistered
├── ExecutionClassResolver.ts       ← ClassResolver backed by an ExecutionManager
├── RunnerMiddleware.ts             ← Middleware delegating to a Runner
├── Runtime.ts                      ← Abstract base class for Client and Server
├── jitarSegment.ts                 ← Pre-registered '@jitar' segment with execution errors
└── index.ts                        ← Public API re-exports
```

## Architecture

### Overview

#### Abstract Base: `Runtime`

Both `Client` and `Server` extend the abstract `Runtime` class, which:

- Registers global functions (`__run`, `ProcedureNotAccessible`) used by remote implementations, decoupling the runtime from specific remote implementations. The constructor throws `RuntimeAlreadyRegistered` when `__run` is already set. The globals are never released, not even on stop (see [One runtime per process](#decisions)).
- Defines abstract methods: `getTrustKey()` and `runInternal(request)`.
- Provides a private `#run` method that converts FQN-based calls into `Request` objects (copying headers from the source request and adding the `HeaderKeys.JITAR_TRUST_KEY` header of `@jitar/services` when a trust key is available) and invokes `runInternal`. Non-OK responses are thrown as their result.

#### Client

The `Client` wraps a `LocalWorker` (connected to a `RemoteGateway`, both built by `ClientBuilder`) and supports middleware. Key responsibilities:

- **`start()`** / **`stop()`** — Manages lifecycle: starts/stops the worker and middleware manager concurrently, and starts/stops the `RequestPool`. Tracks its state (see [Lifecycle state](#lifecycle-state)), exposed through the `state` getter.
- **`run(request)`** — Delegates to the `MiddlewareManager`, which chains through registered middleware and ultimately the `RunnerMiddleware`.
- **`runInternal(request)`** — Executes via a `RequestPool`.
- **`getTrustKey()`** — Returns `undefined` (clients do not provide a trust key).
- **`#setUp()`** — Starts the worker and middleware, then adds a `RunnerMiddleware` to the middleware chain. When one of the two starts fails, it waits for the other, stops both (best effort, failures ignored) and rethrows the original error.
- **`#tearDown()`** — Stops the middleware and worker concurrently via `Promise.all`.

Configuration requires: `worker`, `middlewareManager`.

#### ClientBuilder

Constructs a `Client` from a `RemoteBuilder`. Internal build pipeline:

1. Creates a `Remote` via the `RemoteBuilder`.
2. Creates a `RemoteSourcingManager` for health, middleware, and execution sourcing.
3. Builds a `HealthManager` from the sourcing manager.
4. Builds a `MiddlewareManager` from the sourcing manager, optionally adding user-provided middleware.
5. Builds an `ExecutionManager` from the sourcing manager, optionally adding user-provided segments, and always adding `jitarSegment`.
6. Builds a `Serializer` using an `ExecutionClassResolver` tied to the execution manager.
7. Builds a `ScheduleManager` from a `Logger` (log level defaults to `LogLevels.WARN`).
8. Builds a `RemoteGateway` for the remote url and `Remote`, and a `LocalWorker` for the remote url that uses the gateway and the managers above.

Configuration accepts: `remoteUrl`, optional `middleware[]`, optional `segments[]`, optional `logLevel`.

#### Server

The `Server` wraps a `LocalProxy` with a configurable runner and provider service. Key responsibilities:

- **`start()`** / **`stop()`** — Manages lifecycle: runs setUp scripts (`ResourceManager`), starts the middleware and proxy concurrently and adds a `RunnerMiddleware` to the middleware chain; stopping reverses this and runs tearDown scripts last. When starting the middleware or proxy fails, the start is rolled back: it waits for both starts, stops the middleware and proxy and runs the tearDown scripts (best effort, failures logged as warnings), then throws `StartingServerFailed` with the original error as cause. When a setUp script fails, nothing is rolled back and the tearDown scripts don't run. Logs startup/shutdown messages (and the RPC procedure names when the runner is a `LocalWorker`). Tracks its state (see [Lifecycle state](#lifecycle-state)), exposed through the `state` getter.
- **Not started** — All operations below (run, provide, health, worker management) respond `ServerNotStarted` (503) when the server is not in the `started` state, because before start (and after stop) the middleware chain has no runner and requests would seem to succeed. `runInternal()` is not guarded: it's only used by procedures that run on a started server.
- **`getTrustKey()`** — Delegates to the proxy's trust key.
- **Request handling** — Exposes one method per operation; the transport layer (e.g. `HttpServer` in `@jitar/http`) maps routes onto them:
  - `/health` → `getHealth()` — Full health status (JSON)
  - `/health/status` → `isHealthy()` — Simple health check (boolean)
  - `/rpc/*procedure` → `run(RunRequest)` — Procedure invocation (validates the FQN, parses the version, runs through middleware)
  - `POST /workers` → `addWorker(AddWorkerRequest)` — Add worker
  - `POST /workers/:id/report` → `reportWorker(ReportWorkerRequest)` — Report worker state
  - `DELETE /workers/:id` → `removeWorker(RemoveWorkerRequest)` — Remove worker
  - The worker operations pass the request's trust key to the gateway; a gateway with a trust key answers a missing or wrong key with `InvalidTrustKey` (401).
  - `GET /:filename` → `provide(ProvideRequest)` — File provision
- **`runInternal(request)`** — Runs directly on the proxy, bypassing middleware.
- **Status codes** — `#respondError` maps errors to HTTP-like status codes with the `ErrorConverter` of `@jitar/execution` (BadRequest→400, Forbidden→403, NotFound→404, NotImplemented→501, PaymentRequired→402, ServiceUnavailable→503, Teapot→418, Unauthorized→401, all others→500), the same mapping the execution manager and `HttpRemote` use.
- **`#determineContentType(content)`** — Maps content types (undefined, null, boolean, number, object, string).
- **`#respondHealth(health)`** — Returns health as JSON.
- **`#respondHealthStatus(healthy)`** — Returns health as boolean.
- **`#respondFile(file)`** — Returns file content.
- **`#respondRunResult(response)`** — Returns procedure response.
- **`#handleError(error, description, level)`** — Shared `catch` handling of the operations: logs `<description> (<error message>)` at `error` level (`warn` for `provide`) and returns `#respondError(error)`.
- **`#respondError(error)`** — Returns error response with appropriate status code.
- **`#respondSuccess(result?)`** — Returns success response.
- **`#toHeaderRecord(headers)`** — Converts `Map<string, string>` to `Record<string, string>`.
- **`#extractLocalGatewayFromProxy()`** — Validates proxy runner is a `LocalGateway` (throws `LocalGatewayNotAvailable` otherwise).

Configuration requires: `proxy`, `remoteWorkerBuilder`, `resourceManager`, `middlewareManager`, `logger`.

#### ServerBuilder

Constructs a `Server` from a `ServiceConfiguration` (constructor takes a `SourcingManager` and a `RemoteBuilder`; `build(configuration, logLevel?)` is async). Supports five service types:

| Configuration Type | Description |
|---|---|
| `GatewayConfiguration` | Gateway mode: uses `DummyProvider` + `LocalGateway` (with a `WorkerManager` for registered workers) |
| `WorkerConfiguration` | Worker mode: uses `DummyProvider` + `LocalWorker` (registers at an optional remote gateway) |
| `RepositoryConfiguration` | Repository mode: uses `LocalRepository` + `DummyRunner` |
| `ProxyConfiguration` | Proxy mode: composites a remote repository + remote gateway |
| `StandaloneConfiguration` | Standalone mode: local repository + local worker |

Before anything is built, `build()` checks that at most one service type (`gateway`, `worker`, `repository`, `proxy`, `standalone`) is configured, and throws `MultipleServicesConfigured` (naming the types) otherwise. Build pipeline:

1. Extracts configuration: `setUp`, `tearDown`, `middleware`, `healthChecks`.
2. Creates a `Logger` (uses the `Logger` default level when no `logLevel` is given).
3. Builds a `HealthManager` from health check filenames (with `.js` extension assured).
4. Builds a `ScheduleManager` from the logger.
5. Builds a `LocalProxy` based on the service configuration type (throws `NoServiceConfigured` if none matches). For worker-based services this builds an `ExecutionManager` from segment names (mapped to `./<name>.segment.js`), adding `jitarSegment`, and a `Serializer` using an `ExecutionClassResolver`.
6. Builds a `ResourceManager` from setUp/tearDown scripts (with `.js` extension assured).
7. Builds a `MiddlewareManager` from middleware filenames (with `.js` extension assured).
8. Builds a `RemoteWorkerBuilder` with optional `unavailableThreshold` and `stoppedThreshold`.

#### ResourceManager

Manages lifecycle scripts (`setUp` / `tearDown`). On `start()`, imports all setup scripts via the `SourcingManager`, concurrently (`Promise.all`, no defined order). On `stop()`, imports all teardown scripts the same way. This is intended (see [Decisions](#decisions)).

#### RunnerMiddleware

A `Middleware` implementation that delegates request handling to a `Runner`. Added to the client's (and server's) middleware chain during setup.

#### ExecutionClassResolver

Implements `ClassResolver` for serialization, mapping classes to their FQN and back via an `ExecutionManager`.

#### jitarSegment

A pre-registered `Segment('@jitar')` that includes all execution-related error types (`ImplementationNotFound`, `InvalidParameterValue`, `InvalidVersionNumber`, `MissingParameterValue`, `ProcedureNotFound`, `UnknownParameter`). Always added to both client and server execution managers.

### Decisions

- **Globals for remote implementations**: `__run` and `ProcedureNotAccessible` are set on `globalThis` so remote implementations can be bundled separately from Jitar.
- **One runtime per process**: A process has one runtime for its whole life: `@jitar/cli` builds one `Server`, and a browser application builds one `Client`. Building a `Client` or `Server` registers the globals, and building a second one throws `RuntimeAlreadyRegistered` instead of silently taking over the remote calls of the first. The globals are never released, so this also holds after the first runtime is stopped (or was never started): a stopped runtime can't be replaced within the same process. Releasing the globals on stop was considered and rejected, because there is no use case for replacing a runtime yet.
- **Middleware only on external requests**: `Server.run()` goes through the `MiddlewareManager`; `runInternal()` (used by `__run`) bypasses it.
- **Transport-agnostic server**: `Server` returns plain `ServerResponse` objects; HTTP specifics live in `@jitar/http`.
- **Roll back a failed start**: A failed `start()` stops what did start, so a process that exits after a failed start-up doesn't leave resources open. The tearDown scripts only run when all setUp scripts succeeded, because it's unknown what a failing setUp script did. A proxy (or worker) whose own start failed already counts as stopped in `@jitar/services`, so the roll back can't clean up inside it.
- **Set up and tear down scripts run in parallel**: The scripts in the `setUp` and `tearDown` lists run concurrently, in no defined order. Scripts that must run in a specific order are grouped into a single script by the application (documented in `documentation/docs/develop/setup-and-teardown.md`). Running them sequentially was considered and rejected.
- **Builders assemble everything**: `Client` and `Server` receive fully built dependencies; all wiring lives in `ClientBuilder` / `ServerBuilder`.
- **One-shot lifecycle**: `start()` and `stop()` are called once per runtime: at the start and end of the process (`@jitar/cli` through `HttpServer`) or of the application that uses the client. `stop()` is a clean-up, not a pause: the managers clear everything they hold, including what the builders added before start (the configured segments, `jitarSegment` and the configured middleware), and a next `start()` only reloads what comes from files. A stopped `Client` or `Server` can't be restarted, and no new one can be built in the same process (see One runtime per process). This is enforced, see [Lifecycle state](#lifecycle-state).

## Coding Conventions

- **Private fields** — Use the `#` private field syntax (e.g., `readonly #url: string`).
- **Allman brace style** — Opening braces on a new line, except for single-line functions.
- **Defaults** — Use default parameter values for optional lists (`filenames: string[] = []`) and the `??` nullish coalescing operator for optional configuration values (`configuration.logLevel ?? LogLevels.WARN`).
- **No inline ESLint disables** — Do not use `// eslint-disable-next-line` without explicit approval. (Existing exception: `RunnerMiddleware.handle` uses `@typescript-eslint/no-unused-vars`.)
- **Export style** — Use `export default` for classes, constants and types, `export { default as ... }` for named re-exports in `index.ts`, and `export { type default as ... }` / `export type { ... }` for type-only exports.
- **Import ordering** — Standard library imports first, then monorepo packages (`@jitar/*`), then local files (`../` before `./`), each block sorted alphabetically. Use `import type` for a module that only provides types, and the inline `type` modifier when a module provides both (`import LifecycleStates, { type LifecycleState } from ...`).
- **Type definitions** — Define configuration types as `readonly` record types with optional fields.
- **Error classes** — Follow the Errors rules of [`CODING_STANDARDS.md`](../../CODING_STANDARDS.md): errors returned to callers of the `Server` operations extend the matching `@jitar/errors` base, so `Server` maps them to the right status code (e.g. `ServerNotStarted extends ServiceUnavailable`, `InvalidProcedureName extends BadRequest`). Other errors, for building and the lifecycle (`NoServiceConfigured`, `RuntimeAlreadyRegistered`, `StartingServerFailed`, `ClientRestartNotSupported`, ...), extend `Error`, and errors that wrap another error pass it as `{ cause }`.
- **Index file** (`src/index.ts`) re-exports all public types organized by category (definitions, client, server).

## Definitions

| File | Description |
|---|---|
| `LifecycleStates` | Lifecycle state constants of `Client` and `Server`: `CREATED` (`created`), `STARTING` (`starting`), `STARTED` (`started`), `STOPPING` (`stopping`), `STOPPED` (`stopped`), with the derived `LifecycleState` union type (both exported) |
| `ContentTypes` | Content type constants: `NULL` (`application/null`), `UNDEFINED` (`application/undefined`), `BOOLEAN` (`application/boolean`), `NUMBER` (`application/number`), `JSON` (`application/json`), `TEXT` (`text/plain`), with the derived `ContentType` union type (not exported from the package). `ServerResponse.contentType` stays a `string`, because a provided file can have any MIME type |

## Types

| File | Description |
|---|---|
| `ServerResponse` | Response of every `Server` operation: `{ result: unknown, contentType: string, headers: Record<string, string>, status: number }` |
| `RunRequest` | Procedure invocation: `{ fqn, version?, args, headers, mode }` |
| `AddWorkerRequest` | Worker registration: `{ url, procedureNames, trustKey? }` |
| `RemoveWorkerRequest` | Worker removal: `{ id, trustKey? }` |
| `ReportWorkerRequest` | Worker state report: `{ id, state, trustKey? }` |
| `ProvideRequest` | File provision: `{ filename }` |

## Error Handling

| Error | When |
|---|---|
| `StartingClientFailed` | When `Client.start()` fails (wraps the underlying error with `{ cause }`) |
| `StoppingClientFailed` | When `Client.stop()` fails (wraps the underlying error with `{ cause }`) |
| `StartingServerFailed` | When `Server.start()` fails (wraps the underlying error with `{ cause }`) |
| `StoppingServerFailed` | When `Server.stop()` fails (wraps the underlying error with `{ cause }`) |
| `ClientRestartNotSupported` | When `Client.start()` is called after the client was stopped (extends `Error`) |
| `ServerRestartNotSupported` | When `Server.start()` is called after the server was stopped (extends `Error`) |
| `ServerNotStarted` | When a `Server` operation is called while the server is not started (extends `ServiceUnavailable`, so status 503; returned, not thrown) |
| `NoServiceConfigured` | When `ServerBuilder` cannot match any service type in the configuration |
| `MultipleServicesConfigured` | When `ServerBuilder` gets a configuration with more than one service type (extends `Error`; the message names the types) |
| `MissingProcedureName` | When a run request has an empty procedure name (extends `BadRequest`, so status 400; returned, not thrown) |
| `InvalidProcedureName` | When a run request's procedure name contains `..` (extends `BadRequest`, so status 400; returned, not thrown) |
| `InvalidWorkerState` | When a worker report has a state that isn't one of the `States` of `@jitar/services` (extends `BadRequest`, so status 400; returned, not thrown) |
| `LocalGatewayNotAvailable` | When a worker operation (add, report, remove) is called on a server whose runner isn't a `LocalGateway` (extends `BadRequest`, so status 400; returned, not thrown) |
| `RuntimeAlreadyRegistered` | When a `Client` or `Server` is constructed while another runtime has registered the globals (extends `Error`; thrown by the builders). Also after the other runtime is stopped, because the globals are never released |

Operation errors in `Server` (run, provide, health, workers) are not thrown; they are logged and returned as a `ServerResponse` with the mapped status code.

### Lifecycle state

`Client` and `Server` track their state with `LifecycleStates`: `created` → `starting` → `started` → `stopping` → `stopped`. (They don't use the `States` of `@jitar/services`, which describe availability.)

- `start()` only runs from `created`. In `starting` or `started` it does nothing; in `stopped` it throws `ClientRestartNotSupported` / `ServerRestartNotSupported` (one-shot lifecycle).
- `stop()` only runs from `started`; otherwise it does nothing.
- A failed start or stop ends in `stopped`: the roll back (or the partial tear down) already cleared what the builder configured, so retrying would be the unsupported restart.

## Testing

Tests use Vitest and follow the `write-test` skill. The `test/` folder mirrors `src/`:

- `test/` — `Runtime`, `ExecutionClassResolver`, `RunnerMiddleware` and `jitarSegment`. The shared fixtures in `test/fixtures/` hold the test doubles used by all folders: `MemorySourcingManager` (records imports and forks, serves modules from `MODULES` and globs / files from `ASSETS`), `TestRemote` / `TestRemoteBuilder` (accepts worker registration and removal, so a worker can register at a remote gateway), `TestMiddleware` (marks responses with an `x-middleware` header), `MemoryWriter` (`WRITERS.MEMORY`, records log messages) and a `TestRuntime`. `globals.fixture.ts` reads the globals (`GLOBALS`) and resets them (`resetGlobals()`).
- `test/client/` — `Client` and `ClientBuilder`.
- `test/server/` — `Server`, `ServerBuilder` and `ResourceManager`. The request inputs are fixtures (`RUN_REQUESTS`, `ADD_WORKER_REQUESTS`, `REPORT_WORKER_REQUESTS`, `REMOVE_WORKER_REQUESTS`); only requests for a worker that a test added are created in the test, because the gateway assigns the id. `TestProvider` maps special filenames to errors to cover the status code mapping, and can fail on start to cover the roll back. `MIDDLEWARES.MEMORY` records the last request and is cleared before each worker server test. Scenarios that assert imports (`START_ROLLBACK`, `SET_UP_FAILING`) use their own `MemorySourcingManager`.

Because only one runtime can be registered per process and a runtime never releases the globals, the `RUNTIMES`, `CLIENTS` and `SERVERS` fixtures are factories: each test (or group, through `beforeAll` / `afterAll`) builds the runtime it needs, stops it if it was started, and calls `resetGlobals()` afterwards (in an `afterEach` or `afterAll`), so the next test can build one. The `Server` operations are grouped per server variant (worker, gateway, protected gateway, logging worker, health failing). Most groups share one started server (`useStartedServer`); the gateway groups get a new server per test (`useStartedServer(create, true)`), because added workers would otherwise carry over between tests.

Note that `Client.runInternal` runs through the request pool back into `Client.run`, so client middleware also applies to internal (`__run`) calls, while `Server.runInternal` bypasses the middleware.

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build with tsc |
| `npm run test` | Run tests with Vitest |
| `npm run test-coverage` | Run tests with v8 coverage |
| `npm run lint` | Lint with ESLint |
| `npm run clean` | Remove `dist/` directory |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
