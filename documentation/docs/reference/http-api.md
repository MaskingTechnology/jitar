---
description: Reference for all HTTP endpoints, request headers and response headers of Jitar services.
---

# HTTP API

Every Jitar service exposes the same set of HTTP endpoints. What an endpoint does depends on the service type. For calling functions, see the [RPC API guide](../integrate/rpc-api).

## Endpoints

| Method and path | Description | Services |
|:--|:--|:--|
| `GET /rpc/{fqn}` | Call a function, arguments in the query string | standalone, worker, gateway, proxy |
| `POST /rpc/{fqn}` | Call a function, arguments in a JSON or form body | standalone, worker, gateway, proxy |
| `HEAD /rpc/{fqn}` | Dry run, arguments in the query string | standalone, worker, gateway, proxy |
| `OPTIONS /rpc/{fqn}` | Dry run, arguments in the body | standalone, worker, gateway, proxy |
| `GET /health` | Health per check, as JSON: `{ "<name>": true }` | all |
| `GET /health/status` | Overall health: `true` or `false` as text. Always status 200 | all |
| `POST /workers` | Register a worker: `{ "url": "...", "procedureNames": [...] }`. Returns `{ "id": "..." }` | gateway |
| `POST /workers/{id}/report` | Report a worker's state: `{ "state": "available" }` | gateway |
| `DELETE /workers/{id}` | Unregister a worker | gateway |
| `GET /{path}` | Serve a file that matches the `assets` patterns | standalone, repository, proxy |

Services answer endpoints that aren't theirs with `501 Not implemented` (functions on a repository, files on a worker or gateway) or `400` (`/workers` on anything but a gateway).

The `/workers` endpoints are for Jitar's own use. Protect them with a gateway [trust key](../deploy/security#trust-keys).

## Request headers

| Header | Description |
|:--|:--|
| `x-jitar-procedure-version` | The function version to call, like `2.0.0`. Default `0.0.0`. Jitar picks the exact or closest lower version |
| `x-jitar-trust-key` | The trust key, for protected functions and the `/workers` endpoints |
| `x-jitar-data-encoding` | `serialized` to send arguments and receive results in Jitar's [serialized format](../integrate/rpc-api#results) |
| `x-forwarded-for`, `x-forwarded-host`, `x-forwarded-proto` | Passed on as received when `proxied` is `true`, set by Jitar when `false` |

All other headers are available to middleware and functions through the request, except hop-by-hop and transport headers like `connection`, `content-length` and `accept-encoding`. Header names are lower case.

## Response headers

| Header | When | Value |
|:--|:--|:--|
| `x-content-type-options` | Always | `nosniff` |
| `content-security-policy` | Errors, health and worker responses | `default-src 'none'; frame-ancestors 'none'` |
| `cache-control` | Function results | `rpcCacheControl` (default `no-cache`); `no-store` on failure |
| `cache-control` | Files | `fileCacheControl` (default `public, max-age=86400`); `no-store` on failure |
| `cache-control` | Health and worker responses | `no-cache` |
| `x-jitar-content-type` | Function results | `text/plain`, `application/json`, `application/number`, `application/boolean`, `application/null` or `application/undefined` |
| any | Set by middleware | Copied to the response; replaces the defaults above, except `content-type` and `x-jitar-content-type` |

A `location` header set by middleware turns the response into a `302` redirect.

## Status codes

| Status | Cause |
|:--|:--|
| 200 | Success, including successful dry runs and unhealthy health responses |
| 302 | Middleware set a `location` header |
| 400 | Invalid arguments, version, path, function name or worker request |
| 401 | Missing or wrong trust key, or `Unauthorized` thrown |
| 402, 403, 404, 418, 501, 503 | The matching [error class](../develop/error-handling#status-codes) thrown, or a Jitar error |
| 413 | Request body larger than `bodyLimit` |
| 500 | Any other error, or no worker available |

Error bodies are plain text with the error message. Errors that happen before a request reaches Jitar's runtime, like an oversized body, get the standard status text instead.
