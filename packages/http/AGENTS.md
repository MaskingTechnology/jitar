# @jitar/http

Extends the root [`AGENTS.md`](../../AGENTS.md). The HTTP transport layer: `HttpServer` exposes a Jitar `Server` as an Express app, and `HttpRemote` implements `Remote` over HTTP. Private package.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing a route, the wire protocol, the server lifecycle or error handling: it holds the consumers, routes, flows, patterns and design decisions.

## Constraints

- **Narrow public surface**: `src/index.ts` exports only `HttpServer`, `HttpServerBuilder`, `HttpRemoteBuilder` and the `HttpConfiguration` type. `HttpRemote` is only created through `HttpRemoteBuilder`. `HttpServerBuilder.build(server, configuration)` only creates the `HttpServer`: it exists so the CLI `start` command can receive it in its constructor (and its tests can replace it), and holds no mapping.
- **Client side is browser-safe**: `jitar/client` bundles `HttpRemoteBuilder`, so `HttpRemote` and `FetchHttpClient` use only APIs that exist in browsers and Node.js. The one exception is `HttpRemote.provide`, which uses `Buffer` (from the `File` model of `@jitar/sourcing`, `Buffer | string`) and is server-only: call it only from server code. Making it browser-safe means changing that model to `Uint8Array | string`.
- **Throw, don't respond**: handlers throw and return their promise, so Express 5 passes every rejection on to the one error handler registered last. An unhandled rejection ends the Node.js process.
- **Error responses leak nothing**: only messages of Jitar client errors (no `.status`, below 500) reach the client; everything else gets the `STATUS_CODES` text. Error responses are always `text/plain`, because a message can echo request input.
- **Default response headers**: every response, error responses included, starts with `X-Content-Type-Options: nosniff`. Its middleware is registered before the body parsers, because Express skips it for a body parser error.
- **Headers per route**: each handler sets its own default headers before `#transformResponse`:

  | Response | `Content-Security-Policy` | `Cache-Control` |
  | --- | --- | --- |
  | health, add and report worker | `INFRA_SECURITY_POLICY` | `no-cache` |
  | remove worker | `INFRA_SECURITY_POLICY` | none (a `DELETE` response is never cached) |
  | errors (`#handleError`) | `INFRA_SECURITY_POLICY` | `no-store` (replaces one set before the error, like the RPC default when an application header is invalid) |
  | RPC results | none (the application's choice) | `rpcCacheControl` (default `no-cache`) |
  | files | none (the application's pages) | `fileCacheControl` (default `public, max-age=86400`) |
  | failed RPC results and files (status 400 or higher) | none | `no-store` (the server returns a failure as a response, which must not be cached like a result or file) |

  The constructor checks `fileCacheControl` and `rpcCacheControl` with `validateHeaderValue` of `node:http`, so an invalid value (like one with a newline) throws `ERR_INVALID_CHAR` at startup instead of making every file or RPC request fail with a 500. `INFRA_SECURITY_POLICY` is `default-src 'none'; frame-ancestors 'none'`. These are defaults only: `#transformResponse` sets the headers of the `ServerResponse` next, so one with the same name replaces them (Node.js compares header names case-insensitively). It sets the status and `content-type` after them, so the application cannot change the content type.
- **`x-jitar-content-type` only on RPC results**: `#run` passes `serialized = true` to `#transformResponse`, the only caller that does. Health, worker and file responses carry only `content-type`, which `HttpRemote` falls back to. `#handleError` removes it, because it may have been set (by `#transformResponse` or an application header) before the error.
- **`HEAD /rpc/*procedure` is a dry run, registered before GET**: Express otherwise routes HEAD to the GET handler and runs the procedure.
- **`HttpRemote.run` keeps the run mode**: it sends a dry run as `OPTIONS` with the arguments in the JSON body, which the next `HttpServer` runs as a dry run again. A `POST` would make a forwarded dry run (by a proxy or gateway) execute the procedure at the worker.
- **Encode per path segment**: `HttpRemote` URL-encodes each segment of an fqn or filename, so slashes keep their meaning. The worker id goes into the URL as is: the gateway generates it as a UUID (`IdGenerator` of `@jitar/services`).
- **`IgnoredHeaderKeys`** extends `MessageHeaderKeys` with the headers `fetch` sets itself (`accept-encoding`, `user-agent`, `expect`): together the headers that make `fetch` reject a forwarded request, plus `content-encoding`: the body parser has already decoded the body, so forwarding it would make the worker decode the plain body again. `host` is kept on purpose: procedures may read it, and `fetch` replaces it. It is typed `readonly string[]` (not `as const`), so `includes` accepts any header name.
- **`MessageHeaderKeys`** holds the headers of a single HTTP message (hop-by-hop, `content-length`, `content-encoding`). `HttpRemote.run` drops them (and both content types) from a peer response, and `HttpServer` never sets them from a `ServerResponse`. Typed `readonly string[]`, like `IgnoredHeaderKeys`.
- **Trust key in the header**: every worker call (add, report, remove) sends the trust key in `x-jitar-trust-key`, never in the body. The header name comes from `HeaderKeys` of `@jitar/services`, which owns it.
- **Redirects**: a known limitation in browsers (see ARCHITECTURE.md). The open alternatives are failing with a clear error on status `0`, or sending the location in a Jitar header the client can read.

## Errors

| Error | Thrown when | Message |
| --- | --- | --- |
| `InvalidPath` (`BadRequest`) | a file path has a malformed percent-encoding | `Invalid path '<path>'` |
| `InvalidWorkerRequest` (`BadRequest`) | an add or report worker request fails validation (a remove request has nothing to validate: the route only matches a non-empty id and the trust key is a single string header) | `Invalid worker request` + each validation error on its own `\n => ` line |
| `StartingHttpServerFailed` | `start()` fails (`cause` = original error, e.g. `EADDRINUSE`) | `Starting http server failed` |
| `StoppingHttpServerFailed` | `stop()` fails (`cause` = original error) | `Stopping http server failed` |
| `RestartingHttpServerNotSupported` | `start()` is called once `stop()` has been called (the lifecycle is one-shot, like the one of the `Server`) | `Restarting a stopped http server is not supported` |

## Testing

- **`HttpRemote.spec.ts`** uses `TestHttpClient`, which returns a clone of the predefined `Response` per URL (a body can only be read once; see `httpResponses.fixture.ts`) and records `lastUrl` and `lastOptions`.
- **`HttpServer.spec.ts`** runs over real HTTP: each server listens on its own fixed port (`VALUES.PORTS`, kept below the ephemeral port ranges, which start at 32768 on Linux) and wraps a `MemoryServer`. Send requests with `fetch` and check both `lastRequest` on the `MemoryServer` and the HTTP response.
- **`MemoryServer`** returns canned `ServerResponse`s (`serverResponses.fixture.ts`, run responses selected by fqn, `VALUES.FILENAMES.CACHED` gets a file with its own `Cache-Control`, `VALUES.FILENAMES.NON_EXISTING` a 404). It throws for the `FAILING_WORKER` values to reach the error handler (the real `Server` never throws), fails `start`/`stop` when constructed with `{ start: true }` / `{ stop: true }`, and takes a start delay as second argument. Like the real `Server`, it ignores a stop until started. Unlike it, it allows a restart, so the lifecycle tests show that `HttpServer` refuses one itself. It releases the runtime globals after construction, so several servers fit in one process.
- `HttpRemoteBuilder`, `HttpServerBuilder` and `FetchHttpClient` are not tested: they only delegate.
