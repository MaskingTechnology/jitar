# @jitar/http

Extends the root [`AGENTS.md`](../../AGENTS.md). The HTTP transport layer: `HttpServer` exposes a Jitar `Server` as an Express app, and `HttpRemote` implements `Remote` over HTTP. Private package.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing a route, the wire protocol, the server lifecycle or error handling: it holds the consumers, routes, flows, patterns and design decisions.

## Constraints

- **Narrow public surface**: `src/index.ts` exports only `HttpServer`, `HttpRemoteBuilder` and the `HttpConfiguration` type. `HttpRemote` is only created through `HttpRemoteBuilder`.
- **Client side is browser-safe**: `jitar/client` bundles `HttpRemoteBuilder`, so `HttpRemote` and `FetchHttpClient` use only APIs that exist in browsers and Node.js. The one exception is `HttpRemote.provide`, which uses `Buffer` (from the `File` model of `@jitar/sourcing`, `Buffer | string`) and is server-only: call it only from server code. Making it browser-safe means changing that model to `Uint8Array | string`.
- **Throw, don't respond**: handlers throw and return their promise, so Express 5 passes every rejection on to the one error handler registered last. An unhandled rejection ends the Node.js process.
- **Error responses leak nothing**: only messages of Jitar client errors (no `.status`, below 500) reach the client; everything else gets the `STATUS_CODES` text. Error responses are always `text/plain`, because a message can echo request input.
- **Default response headers**: every response, error responses included, starts with `X-Content-Type-Options: nosniff`. Its middleware is registered before the body parsers, because Express skips it for a body parser error.
- **API headers**: Jitar's own responses (RPC, health, workers, errors) get `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` through `#transformApiResponse` (errors in `#handleError`). RPC results also get the `rpcCacheControl` (default `no-cache`); health and worker responses get none, because their callers (gateways, probes, monitoring) don't cache. File responses get no security policy (they are the application's pages), only the `fileCacheControl` (default `public, max-age=86400`). These are defaults only: a header of the `ServerResponse` with the same name replaces them (Node.js compares header names case-insensitively).
- **`HEAD /rpc/*procedure` is a dry run, registered before GET**: Express otherwise routes HEAD to the GET handler and runs the procedure.
- **Encode per path segment**: `HttpRemote` URL-encodes each segment of an fqn or filename and the worker id, so slashes keep their meaning.
- **`IgnoredHeaderKeys`** extends `MessageHeaderKeys` with the headers `fetch` sets itself (`accept-encoding`, `user-agent`, `expect`): together the headers that make `fetch` reject a forwarded request, plus `content-encoding`: the body parser has already decoded the body, so forwarding it would make the worker decode the plain body again. `host` is kept on purpose: procedures may read it, and `fetch` replaces it. It is typed `readonly string[]` (not `as const`), so `includes` accepts any header name.
- **`MessageHeaderKeys`** holds the headers of a single HTTP message (hop-by-hop, `content-length`, `content-encoding`). `HttpRemote.run` drops them (and both content types) from a peer response, and `HttpServer` never sets them from a `ServerResponse`. Typed `readonly string[]`, like `IgnoredHeaderKeys`.
- **Trust key in the header**: every worker call (add, report, remove) sends the trust key in `x-jitar-trust-key`, never in the body. The header name comes from `HeaderKeys` of `@jitar/services`, which owns it.
- **Redirects**: a known limitation in browsers (see ARCHITECTURE.md). The open alternatives are failing with a clear error on status `0`, or sending the location in a Jitar header the client can read.

## Errors

| Error | Thrown when | Message |
| --- | --- | --- |
| `InvalidPath` (`BadRequest`) | a file path has a malformed percent-encoding | `Invalid path '<path>'` |
| `InvalidWorkerRequest` (`BadRequest`) | an add or report worker request fails validation (a remove request has nothing to validate: the route only matches a non-empty id and the trust key is a single string header) | `Invalid worker request` + each validation error on its own `\n => ` line |
| `InvalidWorkerId` | `addWorker` gets a body that is not JSON or has no string `id` (one error kind, so the content type is not checked) | `Invalid worker id: <id>` (`undefined` when the body is not JSON or has no `id`) |
| `InvalidHealth` | `getHealth` gets a body that is not a JSON object with only boolean values (one error kind, like `InvalidWorkerId`) | `Invalid health` |
| `StartingHttpServerFailed` | `start()` fails (`cause` = original error, e.g. `EADDRINUSE`) | `Starting http server failed` |
| `StoppingHttpServerFailed` | `stop()` fails (`cause` = original error) | `Stopping http server failed` |

## Testing

- **`HttpRemote.spec.ts`** uses `TestHttpClient`, which returns a clone of the predefined `Response` per URL (a body can only be read once; see `httpResponses.fixture.ts`) and records `lastUrl` and `lastOptions`.
- **`HttpServer.spec.ts`** runs over real HTTP: each server listens on its own fixed port (`VALUES.PORTS`) and wraps a `MemoryServer`. Send requests with `fetch` and check both `lastRequest` on the `MemoryServer` and the HTTP response.
- **`MemoryServer`** returns canned `ServerResponse`s (`serverResponses.fixture.ts`, run responses selected by fqn). It throws for the `FAILING_WORKER` values to reach the error handler (the real `Server` never throws), fails `start`/`stop` when constructed with `{ start: true }` / `{ stop: true }`, and takes a start delay as second argument. Like the real `Server`, it ignores a stop until started. It releases the runtime globals after construction, so several servers fit in one process.
- `HttpRemoteBuilder` and `FetchHttpClient` are not tested: they only delegate.
