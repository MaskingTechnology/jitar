---
description: What Jitar secures itself and how to secure the rest with middleware - access levels, files, authentication, cross-site requests, CORS, headers and HTTPS.
---

# Security

Jitar is a lightweight runtime: it secures **itself**, and your application secures **itself**. This page shows how Jitar handles its side, and how to handle yours, mostly in [middleware](./middleware). For the production checklist, see [Securing a deployment](../deploy/security).

## Shared responsibility

**Jitar protects what it exposes by itself:**

* access to functions, through [access levels](../concepts/segments#access-levels) and [trust keys](../deploy/security#trust-keys);
* worker registration at the gateway, through the gateway's trust key;
* the application files, through the [asset allowlist](#file-access);
* argument names, nesting depth and file paths of incoming requests;
* what its own responses contain: stack traces are never sent, and [default security headers](#response-headers) are set.

**Your application protects what depends on its own logic:**

* [authentication and authorization](#authentication-and-authorization) of users;
* protection against [cross-site requests](#cross-site-requests) when you use cookies;
* trusting [forwarded headers](#forwarded-headers);
* [HTTPS](#https), and the security headers of your pages;
* access from a frontend on another domain, through [CORS](#cross-origin-requests);
* [validation](./validation) of argument values, [rate limiting](#rate-limiting), and the content of [error messages](#error-messages).

## File access

A repository or standalone service only serves files that match its `assets` patterns, relative to the `assetRoot`. Everything else is a `404`, also when the file exists. Paths that try to leave the asset root are refused.

```json
{
    "standalone":
    {
        "assetRoot": "./app",
        "assets": ["index.html", "assets/**/*"]
    }
}
```

Keep the patterns narrow, and keep backend code out of the asset root: the build output of your functions is in the same `target` folder.

::: warning SYMBOLIC LINKS
The path check is lexical: a symbolic link inside the asset root that points outside it is followed. Don't place links in the asset root.
:::

Modules that are in no segment are shared, and the [Vite plugin](./frontend) includes them in the browser bundle as they are. Keep secrets and backend-only logic in modules that are in a segment.

## Authentication and authorization

Authenticate in middleware, and pass the user to functions as an [optional argument](./middleware#optional-arguments):

```ts
// src/middleware/authentication.ts
import { Unauthorized } from 'jitar';
import type { Middleware, NextHandler, Request, Response } from 'jitar';
import { verifyToken } from '../integrations/auth';

class Authentication implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const header = request.getHeader('authorization');
        const user = header === undefined ? undefined : await verifyToken(header.replace('Bearer ', ''));

        if (user === undefined)
        {
            throw new Unauthorized();
        }

        request.setArgument('*requester', user); // passed to functions with a "requester" parameter

        return next();
    }
}

export default new Authentication();
```

Authorize in a separate middleware that reads `*requester` and throws `Forbidden`, or in the function itself when the rule depends on data. Keeping them apart lets you place them on different services: in a cluster, authentication typically goes on the gateway and authorization on the workers.

[`@jitar-plugins/authentication`](https://github.com/MaskingTechnology/jitar-plugins/tree/main/packages/authentication) provides ready-made middleware for login sessions, with a client side counterpart that adds the session to every call. It keeps sessions in memory, so it suits a single instance of the service that runs it.

### Calls between workers

A call from one worker to another also goes through the gateway, so it passes the authentication middleware again. It doesn't carry the client's `Authorization` header, so the middleware above rejects it. The worker adds its [trust key](../deploy/security#trust-keys) instead, so let calls with a valid key through:

```ts
// src/middleware/isTrusted.ts
import type { Request } from 'jitar';

const TRUST_KEY = process.env.JITAR_TRUST_KEY;

export function isTrusted(request: Request): boolean
{
    return TRUST_KEY !== undefined
        && request.getHeader('x-jitar-trust-key') === TRUST_KEY;
}
```

```ts
// at the start of the handle method
if (isTrusted(request))
{
    return next();
}
```

Always compare the value: a client can send this header too. Do the same in authorization middleware on the workers. The function that makes the call is then responsible for who may trigger it, just like when both functions run in the same process.

### Functions without a login

When some functions can be called without a login, the middleware lets requests without a user through. A client can then send a `requester` argument itself, and pretend to be anyone. Remove it before you set the authenticated user, but after the trust key check, so workers can still pass it on:

```ts
request.removeArgument('requester');
request.removeArgument('*requester');
```

Also make sure that clients can't reach the workers directly, because they trust the user they receive.

## Error messages

The message of an error thrown by a function is sent to the caller, also for unexpected errors with status `500`. Stack traces are never sent. Keep secrets and internal details out of error messages. See [Error handling](./error-handling).

## Cross-site requests

Public functions also accept `GET` with the arguments in the query string, and `POST` with a form-encoded body. Browsers send both from any website, with your cookies. When your application identifies users with a cookie, protect it in one or more of these ways:

* give the session cookie `SameSite=Strict`, or `Lax` combined with one of the next two;
* make sure functions that change data can't be called with `GET`;
* reject cross-site requests in middleware, before authentication:

```ts
import { Forbidden } from 'jitar';
import type { Middleware, NextHandler, Request, Response } from 'jitar';

class CrossSiteProtection implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        if (request.getHeader('sec-fetch-site') === 'cross-site')
        {
            throw new Forbidden('Cross-site requests are not allowed');
        }

        return next();
    }
}

export default new CrossSiteProtection();
```

This trusts every subdomain of your domain. When that's too wide, check the `Origin` header against a list instead.

Credentials in a header, like `Authorization: Bearer …`, need none of this.

## Forwarded headers

Functions and middleware can read the client's IP address, host and protocol from the `X-Forwarded-*` headers. With `proxied: true` (the default, see [HTTP options](../reference/service-configuration#http)) Jitar passes them on as received, which is only safe behind a proxy that sets them. Without such a proxy, set `proxied` to `false` and Jitar sets them itself from the connection.

## Response headers

| Response | Headers set by Jitar |
|:--|:--|
| All | `X-Content-Type-Options: nosniff` |
| Errors, health and worker responses | `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` |
| Function results | `Cache-Control: no-cache` (`rpcCacheControl`), `no-store` when failed |
| Application files | `Cache-Control: public, max-age=86400` (`fileCacheControl`) |

Set other headers on function results [in middleware](./middleware#the-response); they replace the defaults. Set headers for your pages, like a `Content-Security-Policy`, at your proxy.

## HTTPS

Jitar speaks plain HTTP. Terminate HTTPS at a proxy or load balancer, and let it send the `Strict-Transport-Security` header.

## Cross-origin requests

When your frontend runs on another domain than Jitar, add CORS headers in middleware. Jitar answers the browser's preflight `OPTIONS` request with a [dry run](./middleware#dry-runs), so it passes the same middleware as the call itself:

```ts
import { Response } from 'jitar';
import type { Middleware, NextHandler, Request } from 'jitar';

const ALLOWED_ORIGINS = ['https://app.example.com'];

class CrossOriginAccess implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const origin = request.getHeader('origin');

        if (origin === undefined || ALLOWED_ORIGINS.includes(origin) === false)
        {
            const response = await next();
            response.setHeader('Vary', 'Origin');

            return response;
        }

        // Answer the preflight here, so no other middleware rejects it
        const preflight = request.mode === 'dry' && request.getHeader('access-control-request-method') !== undefined;
        const response = preflight ? new Response(200) : await next();

        response.setHeader('Access-Control-Allow-Origin', origin);
        response.setHeader('Access-Control-Allow-Methods', 'GET, POST');
        response.setHeader('Access-Control-Allow-Headers', 'content-type, authorization, x-jitar-data-encoding, x-jitar-procedure-version');
        response.setHeader('Access-Control-Expose-Headers', 'x-jitar-content-type');
        response.setHeader('Vary', 'Origin');

        return response;
    }
}

export default new CrossOriginAccess();
```

* Register it as the **first** middleware of the service that receives the calls, so it answers the preflight before authentication can reject it. Errors thrown by later middleware don't get the headers, so the browser reports a CORS error instead of the status.
* Allow the headers the Jitar client sends (`content-type`, `x-jitar-data-encoding`, `x-jitar-procedure-version`) plus your own, and expose `x-jitar-content-type`: the client needs it to restore booleans, numbers and `null`.
* For cookies, also set `Access-Control-Allow-Credentials: true` and protect against [cross-site requests](#cross-site-requests).

## Rate limiting

Jitar has no rate limiting. Add it at your proxy or load balancer, or in middleware on the service that receives external calls.
