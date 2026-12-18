---
description: Reference for the exports of the jitar and jitar/client packages - error classes, Request, Response, Middleware, HealthCheck and the client.
---

# JavaScript API

Most application code never imports from Jitar. The exports below are for the edges: errors with a status code, middleware, health checks and the client.

| Export | `jitar` | `jitar/client` | Description |
|:--|:--:|:--:|:--|
| Error classes | ✓ | ✓ | [Errors with a status code](#error-classes) |
| `Request`, `Response` | ✓ | ✓ | [The call model](#request) used by middleware and the client |
| `Middleware`, `NextHandler` (types) | ✓ | ✓ | [Middleware interface](#middleware) |
| `HealthCheck` (type) | ✓ | | [Health check interface](#healthcheck) |
| `Version` | ✓ | ✓ | A function version |
| `ClientBuilder`, `HttpRemoteBuilder` | | ✓ | [Programmatic client](#client) |

Use `jitar` in backend code and `jitar/client` in browser code. Other exports (`Segment`, `Procedure`, `Implementation`, `Class`, parameter classes, `BuildHelper`, `LocalConfigurationManager`) are used by generated code and plugins, not by applications.

## Error classes

```ts
import { BadRequest, Unauthorized, PaymentRequired, Forbidden, NotFound, Teapot, ServerError, NotImplemented, ServiceUnavailable } from 'jitar';
```

| Class | Status |
|:--|:--:|
| `BadRequest` | 400 |
| `Unauthorized` | 401 |
| `PaymentRequired` | 402 |
| `Forbidden` | 403 |
| `NotFound` | 404 |
| `Teapot` | 418 |
| `ServerError` | 500 |
| `NotImplemented` | 501 |
| `ServiceUnavailable` | 503 |

All take an optional message: `new NotFound('Account not found')`. See [Error handling](../develop/error-handling).

## Request

```ts
new Request(fqn: string, version: Version, args: Map<string, unknown>, headers: Map<string, string>, mode: 'normal' | 'dry')
```

| Member | Type | Description |
|:--|:--|:--|
| `fqn` | `string` | The function's FQN |
| `version` | `Version` | The requested version |
| `mode` | `'normal' \| 'dry'` | `'dry'` for [dry runs](../develop/middleware#dry-runs) |
| `args` | `Map<string, unknown>` | Arguments by parameter name |
| `headers` | `Map<string, string>` | Headers, lower-case names |
| `getArgument(name)` / `setArgument(name, value)` / `hasArgument(name)` / `removeArgument(name)` / `clearArguments()` | | Arguments. A name starting with `*` is [optional](../develop/middleware#optional-arguments) |
| `getHeader(name)` / `setHeader(name, value)` / `hasHeader(name)` / `removeHeader(name)` / `clearHeaders()` | | Headers, case-insensitive |

A function runs with its `Request` as `this`; see [the request context](../concepts/functions#the-request-context).

## Response

```ts
new Response(status: number, result?: unknown, headers?: Map<string, string>)
```

| Member | Type | Description |
|:--|:--|:--|
| `status` | `number` | Status code, read-only |
| `result` | `unknown` | Return value or thrown error, writable |
| `headers` | `Map<string, string>` | Response headers |
| `getHeader` / `setHeader` / `hasHeader` / `removeHeader` / `clearHeaders` | | Headers, case-insensitive |

## Middleware

```ts
interface Middleware
{
    handle(request: Request, next: NextHandler): Promise<Response>;
}

type NextHandler = () => Promise<Response>;
```

A middleware module default-exports an instance. See [Middleware](../develop/middleware).

## HealthCheck

```ts
interface HealthCheck
{
    readonly name: string;
    readonly timeout?: number; // milliseconds
    isHealthy(): Promise<boolean>;
}
```

A health check module default-exports an instance. See [Health checks](../develop/health-checks).

## Version

```ts
Version.DEFAULT        // 0.0.0
new Version(2, 1, 0)   // 2.1.0
```

## Client

```ts
import { ClientBuilder, HttpRemoteBuilder } from 'jitar/client';

const client = new ClientBuilder(new HttpRemoteBuilder()).build({
    remoteUrl: 'http://localhost:3000', // required
    segments: [],                       // segments that run locally
    middleware: [],                     // Middleware instances
    logLevel: undefined                 // default: warn
});

await client.start();
const response = await client.run(request); // Response
await client.stop();
```

`HttpRemoteBuilder` uses the global `fetch`. See [JavaScript client](../integrate/javascript-client).
