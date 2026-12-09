# @jitar/http

This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information.

## Purpose

This package provides the HTTP transport layer for the Jitar runtime. It implements HTTP-based communication for both client-side remoting (`HttpRemote`) and server-side hosting (`HttpServer`), enabling procedures to be exposed and invoked over HTTP/HTTPS. The package is private (`"private": true`).

## Exports

All exports come from `src/index.ts` (single entry point).

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `HttpConfiguration` | type | Configuration type for `HttpServer` (port, body limit, proxied flag) |
| `HttpRemoteBuilder` | class | `RemoteBuilder` implementation creating `HttpRemote` instances |
| `HttpServer` | class | Express-based HTTP server wrapping a Jitar `Server` |

Not exported (internal only): `FetchHttpClient`, `HttpClient`, `HttpRemote` (only created through `HttpRemoteBuilder`), `InvalidPath`, `InvalidWorkerId`, `InvalidWorkerRequest`, `StartingHttpServerFailed`, `StoppingHttpServerFailed`, and the `definitions/` constants.

## Dependencies

| Package | Usage |
| --- | --- |
| `@jitar/errors` | `BadRequest`, the base class of `InvalidPath` and `InvalidWorkerRequest` |
| `@jitar/execution` | Core execution types: `Request`, `Response`, `ErrorConverter` (also maps errors to status codes in the error handler), `RunModes`, `RunMode` |
| `@jitar/runtime` | Runtime types: `Server`, `ServerResponse`, `ContentTypes`, `AddWorkerRequest` |
| `@jitar/services` | Service interfaces: `Remote`, `RemoteBuilder`, `State`; `HeaderKeys` for the trust key header name |
| `@jitar/sourcing` | File management: `File` |
| `@jitar/validation` | Validation utilities: `Validator`, `ValidationResult` |
| `express` | HTTP server framework (types from dev dependency `@types/express`) |

The Node.js built-in `node:http` is used for the underlying HTTP listener (`Server`) and for the status texts of error responses (`STATUS_CODES`).

## Package structure

```
src/
├── definitions/                ← Constants
│   ├── Defaults.ts             ← Default port, body limit, proxied flag
│   ├── HeaderKeys.ts           ← HTTP header key constants
│   ├── HeaderValues.ts         ← HTTP header value constants
│   ├── IgnoredHeaderKeys.ts    ← Headers excluded from forwarding
│   └── StatusCodes.ts          ← HTTP-only status codes (302, 405)
├── errors/
│   ├── InvalidPath.ts          ← Thrown on a malformed file path
│   ├── InvalidWorkerId.ts      ← Thrown on invalid addWorker responses
│   ├── InvalidWorkerRequest.ts ← Thrown on invalid worker requests
│   ├── StartingHttpServerFailed.ts ← Thrown when start() fails
│   └── StoppingHttpServerFailed.ts ← Thrown when stop() fails
├── interfaces/
│   └── HttpClient.ts           ← HTTP client contract used by HttpRemote
├── types/
│   └── HttpConfiguration.ts    ← HttpServer configuration type
├── FetchHttpClient.ts          ← Native fetch implementation of HttpClient
├── HttpRemote.ts               ← Client-side Remote implementation
├── HttpRemoteBuilder.ts        ← Builds HttpRemote instances
├── HttpServer.ts               ← Server-side Express hosting
└── index.ts                    ← Public API re-exports
```

## Architecture

### Overview

#### Client-Side: HTTP Remoting

The client-side provides an HTTP-based implementation of the `Remote` interface, enabling procedure calls, file serving, and health checks over HTTP.

##### `HttpRemote`

Implements the `Remote` interface. Key responsibilities:

- **`run(request)`** — Invokes a remote procedure via POST on `/rpc/<fqn>` (each path segment of the fqn is URL-encoded, like the filename in `provide`). Serializes the request arguments as a JSON body, adds Jitar-specific headers (`x-jitar-procedure-version`), and deserializes the response based on `x-jitar-content-type` (falling back to `content-type`). Errors are not thrown here; the status is returned in the `Response`. Redirects are not followed (`redirect: 'manual'`); see the redirect decision below for the browser limitation.
- **`provide(filename)`** — Retrieves a static file from the server (each path segment of the filename is URL-encoded), inferring the content type from the response headers (defaults to `application/octet-stream`). Server-only: it creates the content with the Node.js `Buffer`; see the decision below.
- **`isHealthy()` / `getHealth()`** — Health check endpoints (`/health/status`, `/health`).
- **`addWorker(url, procedureNames, trustKey?)`** — Registers a worker on the server and returns its id. Every invalid response (a body that is not valid JSON, or JSON without a string `id`) throws `InvalidWorkerId`, so the caller handles one kind of error. The content type is not checked, because every body that is not JSON fails one of these two checks.
- **`reportWorker(id, state, trustKey?)`** — Reports a worker's state.
- **`removeWorker(id, trustKey?)`** — Removes a registered worker.

Both URL-encode the worker id, and send the trust key (when given) in the `x-jitar-trust-key` header, because a DELETE request has no body. `addWorker` sends it in the body.

Error handling: Responses with status codes outside 200–399 trigger an `ErrorConverter` to produce an appropriate error. The `#callRemote` method has a `throwOnError` parameter to control this behavior.

##### `HttpRemoteBuilder`

Implements `RemoteBuilder`. Creates `HttpRemote` instances, optionally accepting a custom `HttpClient` implementation (defaults to `FetchHttpClient`).

##### `FetchHttpClient`

A thin wrapper around the native `fetch` API that implements the `HttpClient` interface.

##### `HttpClient` (interface)

Defines the contract for HTTP clients used by `HttpRemote`:

```typescript
interface HttpClient
{
    execute(url: string, options?: RequestInit): Promise<Response>;
}
```

#### Server-Side: HTTP Hosting

The server-side exposes an Express.js application that handles incoming HTTP requests and routes them to the underlying Jitar `Server`.

##### `HttpServer`

Wraps an Express application and a Jitar `Server`. `start()` starts the Jitar server and then the HTTP listener, and resolves once the listener listens. When either fails, it stops the Jitar server again (best effort) and rejects with `StartingHttpServerFailed`, with the original error (for example `EADDRINUSE`) as `cause`. A start in progress is kept, so calling `start()` again returns the same start, and `stop()` waits for it to end before it stops; otherwise the listener would start after the stop (for example on Ctrl+C during startup). `stop()` stops them in reverse order, rejects with `StoppingHttpServerFailed` when either fails, and does nothing when the listener is already stopped. Key responsibilities:

- **Route setup** — Registers the following routes:
  - `GET /health` — Full health status (JSON)
  - `GET /health/status` — Simple health check (`true`/`false`)
  - `GET/POST/OPTIONS /rpc/*procedure` — Procedure invocation (GET via query parameters, POST via body, OPTIONS performs a dry run via `RunModes.DRY`)
  - `HEAD /rpc/*procedure` — Responds with 405 and an `Allow: GET, POST, OPTIONS` header. Registered before the GET route, because Express otherwise routes HEAD to the GET handler and runs the procedure, while HEAD must have no side effects
  - `POST /workers` — Add a worker
  - `POST /workers/:id/report` — Report worker state (trust key from the `x-jitar-trust-key` header)
  - `DELETE /workers/:id` — Remove a worker (trust key from the `x-jitar-trust-key` header)
  - Fallback (any unmatched request) — File serving (static file provision). A path with a malformed percent-encoding throws `InvalidPath` (400).

- **Error handling** — Handlers never send an error response themselves: they throw, and every route handler returns its promise, so Express passes the rejection on to one error handler registered last. That handler takes the status the error carries (Express and body parser errors, for example 400 or 413), or else the status `ErrorConverter` of `@jitar/execution` maps the error class to (`BadRequest` → 400, any unknown error → 500). It sends the message of Jitar client errors (status below 500, such as `InvalidPath` and `InvalidWorkerRequest`), and only the standard status text for everything else, because those messages can expose internal details. The response is always `text/plain`, because `send()` serves a string as HTML and a message can contain request input. No error may escape as an unhandled rejection, because Node.js ends the process on one.

- **Middleware pipeline** — Parses data for requests (JSON and URL-encoded), enforces `bodyLimit` on both, and adds default headers (including `X-Content-Type-Options: nosniff`). Disables Express's `X-Powered-By` header.

- **Request extraction** — Extracts FQN from the URL path, procedure version from headers, query/body arguments, and headers (filtering out the headers in `IgnoredHeaderKeys`, so they are never forwarded to a remote worker). Worker requests are validated inline with `Validator`; a failed validation throws `InvalidWorkerRequest` (400) with the validation messages.

- **Response transformation** — Maps the internal `ServerResponse` to an HTTP response, handling content type mapping (boolean, number, undefined, null → `text/plain`), status codes (302 when a `location` header is present), and result serialization. The original content type is always passed in `x-jitar-content-type`.

##### `HttpConfiguration`

Configuration type for `HttpServer` (`src/types/HttpConfiguration.ts`, default export):

```typescript
type HttpConfiguration =
{
    readonly port?: string;       // Default: '3000'
    readonly bodyLimit?: number;  // Default: 200 KB (1024 * 200)
    readonly proxied?: boolean;   // Default: true (when behind a reverse proxy)
};
```

When `proxied` is `false`, the server adds `x-forwarded-proto`, `x-forwarded-host`, and `x-forwarded-for` headers manually.

### Decisions

- **Pluggable HTTP client**: `HttpRemote` depends on the `HttpClient` interface instead of `fetch` directly, so custom clients (and test clients) can be injected via `HttpRemoteBuilder`.
- **Jitar content type header**: The original content type is transported in `x-jitar-content-type` so primitive results (boolean, number, null, undefined) can be restored on the client while being sent as `text/plain`.
- **Proxy-aware by default**: `proxied` defaults to `true`; forwarding headers are only added manually when the server is not behind a reverse proxy.
- **Dry runs over OPTIONS**: `OPTIONS /rpc/*procedure` maps to `RunModes.DRY`.
- **Redirects only work for direct browser requests**: `HttpServer` responds with a 302 when a procedure's response has a `location` header, which works when a browser calls `GET /rpc/<fqn>` directly. `HttpRemote.run` does not follow redirects (`redirect: 'manual'`). In Node.js it returns the 302 with its `location` header, but in browsers the Fetch standard returns an opaque redirect instead: status `0` and no readable headers. A procedure that redirects, called through `jitar/client`, therefore gives a `Response` with status `0` and no `location`. This is a known limitation, not verified in a browser. The alternatives are failing with a clear error on status `0`, or sending the location in a Jitar header that the client can read.
- **`HttpRemote.provide` is server-only**: `HttpRemote` is part of the browser bundle (`jitar/client` exports `HttpRemoteBuilder`), but `provide` creates the file content with `Buffer.from`, which does not exist in browsers. This is accepted, because the browser client only calls `run`; `provide` is only used on the server (a proxy fetching files from a remote repository). The `Buffer` comes from the `File` model of `@jitar/sourcing`, whose content is `Buffer | string`. Making `provide` browser-safe means changing that model to `Uint8Array | string`. Do not call `provide` from client-side code.

## Coding Conventions

- **Private fields** — Use the `#` private field syntax (e.g., `readonly #url: string`).
- **Allman brace style** — Opening braces on a new line, except for single-line functions.
- **Default parameters** — Use the `??` nullish coalescing operator with defaults from the `Defaults` constant.
- **No inline ESLint disables** — Do not use `// eslint-disable-next-line` without explicit approval.
- **Export style** — Use `export default` for classes and types; in `index.ts`, re-export classes with `export { default as ... }` and types with `export type { default as ... }`.
- **Import ordering** — Standard library imports first, then monorepo packages (`@jitar/*`), then local files.

## Definitions

| File | Description |
|---|---|
| `Defaults` | Default configuration values (port, body limit, proxied flag) |
| `HeaderKeys` | HTTP header key constants (content-type, x-jitar-content-type, x-jitar-procedure-version, x-jitar-trust-key, etc.). `JITAR_TRUST_KEY` takes its value from `HeaderKeys` of `@jitar/services`, which owns the trust key and which the runtime uses too |
| `HeaderValues` | HTTP header value constants (application/json, application/octet-stream, nosniff, and the allowed RPC methods) |
| `IgnoredHeaderKeys` | Headers to exclude from forwarding: connection, content-length, accept-encoding, user-agent, and the hop-by-hop headers (keep-alive, transfer-encoding, te, trailer, upgrade, proxy-connection, expect). `host` is kept on purpose: procedures may read it, and fetch replaces it when forwarding. Typed as `readonly string[]` (not `as const`), so `includes` accepts any header name |
| `StatusCodes` | HTTP-only status codes that the Jitar errors don't cover (`FOUND`, `METHOD_NOT_ALLOWED`); the others come from `StatusCodes` of `@jitar/execution` |

## Errors

| Error | When Thrown |
|---|---|
| `InvalidPath` | When a file path has a malformed percent-encoding (extends `BadRequest`, so 400). Message: `Invalid path '<path>'` |
| `InvalidWorkerId` | When `addWorker` receives a response with a body that is not valid JSON, or without a string `id` |
| `InvalidWorkerRequest` | When an add, report or remove worker request fails validation (extends `BadRequest`, so 400). Message: `Invalid worker request` followed by each validation error on its own `\n => ` line |
| `StartingHttpServerFailed` | When `start()` fails to start the Jitar server or the HTTP listener (the original error is the `cause`) |
| `StoppingHttpServerFailed` | When `stop()` fails to close the HTTP listener or stop the Jitar server (the original error is the `cause`) |

## Testing

Tests use **Vitest** with **v8** coverage provider.

- **`HttpRemote.spec.ts`** — Unit tests for `HttpRemote` using a `TestHttpClient` fixture that maps URLs to predefined `Response` objects and records what was sent.
- **`HttpServer.spec.ts`** — Tests for `HttpServer` over real HTTP: each server listens on its own fixed local port (`VALUES.PORTS`) and wraps a `MemoryServer`. The tests send requests with `fetch` and check both the request passed on to the Jitar server and the HTTP response.

`HttpRemoteBuilder` and `FetchHttpClient` are not tested, because they only delegate.

### Test Fixtures

- **`TestHttpClient`** — Implements `HttpClient`, returning a clone of the predefined response for the requested URL (a body can only be read once) and exposing `lastUrl` and `lastOptions`.
- **`MemoryServer`** — Extends the runtime `Server`, returning canned `ServerResponse`s and exposing `lastRequest`. Throws for the `FAILING_WORKER` values, to test the error handler (the real `Server` never throws), and from `start` or `stop` when constructed with `{ start: true }` or `{ stop: true }`. An optional start delay (second constructor argument) makes the start slow (a failing start fails after the delay), and like the real `Server`, a stop is ignored until the server has started. It releases the runtime globals after construction, so several servers can be built in one process.
- **`httpRemotes.fixture.ts`** / **`httpServers.fixture.ts`** — The instances under test (`HTTP_REMOTES`, `HTTP_SERVERS`, `MEMORY_SERVERS`).
- **`httpResponses.fixture.ts`** — Maps URLs to their corresponding `Response` fixtures.
- **`serverResponses.fixture.ts`** — The `ServerResponse`s of the `MemoryServer`; run responses are selected by fqn.
- **`requests.fixture.ts`** — Jitar `Request`s for `HttpRemote.run`.
- **`values.fixture.ts`** — URLs, ports, filenames, worker values and messages.

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build with tsc |
| `npm run test` | Run tests with Vitest |
| `npm run test-coverage` | Run tests with coverage |
| `npm run lint` | Lint with ESLint |
| `npm run clean` | Remove `dist/` directory |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
