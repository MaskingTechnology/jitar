---
description: Intercept incoming function calls with middleware for authentication, logging, headers, caching and arguments.
---

# Middleware

Middleware intercepts function calls. It can read and change the request (arguments and headers), stop it, or change the response. Use it for authentication, authorization, logging, CORS, caching headers and similar cross-cutting logic.

## Writing middleware

A middleware is an object with a `handle` method. It gets the request and a `next` function that runs the rest of the chain:

```ts
// src/middleware/requestLogger.ts
import type { Middleware, NextHandler, Request, Response } from 'jitar';

class RequestLogger implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const started = Date.now();

        const response = await next(); // runs later middleware and the function

        console.log(`${request.fqn} ${response.status} ${Date.now() - started}ms`);

        return response;
    }
}

export default new RequestLogger();
```

The module's **default export must be the instance**, not the class.

Call `next()` to continue, or return or throw without calling it to stop the request:

```ts
import { Unauthorized } from 'jitar';

if (request.getHeader('authorization') === undefined)
{
    throw new Unauthorized('Missing credentials');
}
```

## Registering middleware

List the modules in the service configuration, relative to the source folder (Jitar loads them from the build output, so no extension is needed):

```json
{
    "middleware": ["./middleware/requestLogger", "./middleware/authentication"],
    "standalone": { "segments": ["default"] }
}
```

Middleware runs **in the listed order**: the first one is the outermost and sees the request first and the response last.

For the browser, register client middleware in the [Vite plugin](./frontend#client-middleware) instead.

## Where middleware runs

Middleware of a service runs for every function call that **arrives at that service** (`/rpc/...`), on any service type: standalone, worker, gateway and proxy.

It does **not** run for calls within a process. In a cluster, a call from worker A to a function on worker B passes the middleware of the gateway and of worker B, but not of worker A.

| Setup | Good place for |
|:--|:--|
| Standalone | Everything |
| Gateway | Authentication, rate limiting, CORS: checks that apply to every call from outside |
| Worker | Authorization that depends on the function, logging per segment |
| Browser client | Adding headers like `Authorization` to outgoing calls |

Calls between workers pass the gateway's middleware too. Make sure it accepts them, for example by forwarding the original headers with [`.call(this, ...)`](../concepts/functions#the-request-context).

## The request

| Member | Description |
|:--|:--|
| `fqn` | The function's [FQN](../concepts/functions#names-fqn) |
| `version` | The requested `Version` |
| `mode` | `'normal'`, or `'dry'` for a [dry run](#dry-runs) |
| `args` | All arguments, a `Map` |
| `getArgument(name)`, `setArgument(name, value)`, `hasArgument(name)`, `removeArgument(name)`, `clearArguments()` | Read and change arguments |
| `headers` | All headers, a `Map` with lower-case names |
| `getHeader(name)`, `setHeader(name, value)`, `hasHeader(name)`, `removeHeader(name)`, `clearHeaders()` | Read and change headers. Names are case-insensitive |

### Optional arguments

An argument added in middleware must be a parameter of the called function, or the call fails with `400 Unknown parameter`. Prefix its name with `*` to make it optional: it's passed only to functions that have a parameter with that name, and dropped for all others.

```ts
// middleware: add the authenticated user to every call
request.setArgument('*user', user);
```

```ts
// only functions with a "user" parameter receive it
export async function getProfile(user: User): Promise<Profile> { /* … */ }
```

Only top-level parameters match, not variables inside a destructured parameter.

## The response

| Member | Description |
|:--|:--|
| `status` | The status code (read-only) |
| `result` | The function's return value, or the thrown error. Writable |
| `headers`, `getHeader`, `setHeader`, `hasHeader`, `removeHeader`, `clearHeaders` | Response headers |

Create your own response to answer without running the function:

```ts
import { Response } from 'jitar';

return new Response(200, cachedResult);
```

Headers you set are sent to the caller, and replace Jitar's defaults, such as `Cache-Control`:

```ts
const response = await next();
response.setHeader('Cache-Control', 'max-age=60');
return response;
```

A `Location` header turns the response into a `302` redirect.

## Dry runs

`HEAD` and `OPTIONS` requests are dry runs: they pass the middleware and all checks, but the function doesn't run. When middleware has side effects, like counting calls or writing an audit log, skip them for dry runs:

```ts
if (request.mode === 'dry')
{
    return next();
}
```

## Ready-made middleware

Middleware and health checks for common concerns are available in the [jitar-plugins](https://github.com/MaskingTechnology/jitar-plugins) repository. Examples for authentication, CSRF protection and CORS are on the [Security](./security) page.
