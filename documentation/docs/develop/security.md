---
description: What Jitar secures itself and what your application must secure - access levels, trust keys, files, authentication, CSRF, CORS, headers and HTTPS.
---

# Security

Jitar is a lightweight runtime: it secures **itself**, and your application secures **itself**. This page lists both sides, and shows how to handle the application's side. For the production checklist, see [Securing a deployment](../deploy/security).

## Shared responsibility

**Jitar protects what it exposes by itself:**

* access to functions, through [access levels](../concepts/segments#access-levels) and [trust keys](../deploy/security#trust-keys);
* worker registration at the gateway, through the gateway's trust key;
* the application files, through the [asset allowlist](#file-access);
* argument names, nesting depth and file paths of incoming requests;
* what its own responses contain: stack traces are never sent, and [default security headers](#response-headers) are set.

**Your application protects what depends on its own logic:**

* [authentication and authorization](#authentication-and-authorization) of users, in middleware;
* protection against [cross-site requests](#cross-site-requests) when you use cookies;
* trusting the client information in [forwarded headers](#forwarded-headers);
* [HTTPS](#https) and the security headers of your pages, at your proxy;
* access from a frontend on another domain, through [CORS](#cross-origin-requests);
* [validation](./validation) of argument values, rate limiting, and the content of [error messages](#error-messages).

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

Modules that are in no segment are shared, and the [Vite plugin](./frontend) includes them in the browser bundle as they are. Keep secrets and backend-only logic in modules that are in a segment, and read secrets from environment variables at runtime.

## Authentication and authorization

Use [middleware](./middleware). Separate authentication (who is this?) from authorization (may they do this?), so you can place them on different services in a cluster.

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

```ts
// src/middleware/authorization.ts
import { Forbidden } from 'jitar';
import type { Middleware, NextHandler, Request, Response } from 'jitar';

const ADMIN_FUNCTIONS = ['admin/deleteAccount', 'admin/listAccounts'];

class Authorization implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const requester = request.getArgument('*requester') as { roles: string[] } | undefined;

        if (ADMIN_FUNCTIONS.includes(request.fqn) && requester?.roles.includes('admin') !== true)
        {
            throw new Forbidden();
        }

        return next();
    }
}

export default new Authorization();
```

Register both, authentication first. In a cluster, authentication typically goes on the gateway, so workers only get authenticated calls, and authorization on the workers. Remember that calls between workers also pass the gateway's middleware; forward the user's headers with [`.call(this, ...)`](../concepts/functions#the-request-context) so they pass too.

Functions can also check the requester themselves when the rule depends on data:

```ts
export async function updatePost(requester: User, postId: string, text: string): Promise<void>
{
    const post = await getPost(postId);

    if (post.authorId !== requester.id)
    {
        throw new Forbidden('Not your post');
    }
    // …
}
```

## Error messages

The message of an error thrown by a function is sent to the caller, also for unexpected errors with status `500`. Stack traces are never sent. Don't put secrets, queries or internal details in error messages, and wrap errors from libraries (like database drivers) in your own errors at the edge of your integrations. See [Error handling](./error-handling).

## Cross-site requests

Every public function can be called through the [RPC API](../integrate/rpc-api), in three ways:

* `GET /rpc/{fqn}` with the arguments in the query string;
* `POST /rpc/{fqn}` with a JSON body;
* `POST /rpc/{fqn}` with a URL-encoded body, as an HTML form sends it.

The first and the last are requests a browser sends from any website without asking your application first. A link, an image or a form on another site is enough. When your application identifies users with a cookie, the browser adds that cookie to these requests too. Another site can then call your functions on behalf of a logged-in user. This is cross-site request forgery (CSRF).

You don't have to worry about this when your application sends its credentials in a header, like an `Authorization` header with a token. A browser never adds that header to a request from another site.

When you do use cookies, protect your application in one or more of these ways:

* Set the `SameSite` attribute of the session cookie to `Strict` or `Lax`, so browsers don't send it with requests from other sites. `Lax` still sends it when another site links to a function with `GET`, so `Lax` alone is not enough when a function that changes data can be called with `GET`: combine it with one of the next two.
* Make sure functions that change data cannot be called with `GET`, or don't use cookies for them.
* Reject cross-site requests in middleware, before the authentication middleware.

Modern browsers tell where a request comes from in the `Sec-Fetch-Site` header. A middleware can use it to reject requests from other sites:

```ts
import { Forbidden } from 'jitar';
import type { Middleware, NextHandler, Request, Response } from 'jitar';

class CrossSiteProtection implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        // Browsers send 'same-origin', 'same-site', 'cross-site' or 'none'.
        // Clients other than browsers don't send the header at all.
        if (request.getHeader('sec-fetch-site') === 'cross-site')
        {
            throw new Forbidden('Cross-site requests are not allowed');
        }

        return next();
    }
}

export default new CrossSiteProtection();
```

::: tip
This middleware lets `same-site` requests through, so it trusts every subdomain of your domain, like `blog.example.com` next to `app.example.com`. When one of them is not yours or hosts content of others, or when your frontend runs on another domain, check the `Origin` header against a list of allowed origins instead, or use a CSRF token.
:::

## Forwarded headers

Functions and middleware can read the client information from the `X-Forwarded-For`, `X-Forwarded-Host` and `X-Forwarded-Proto` headers, for example to log the IP address of the user or to build a URL.

By default Jitar expects to run behind a proxy (the `proxied` option of the [HTTP options](../reference/service-configuration#http)), and passes these headers on as it receives them. That is only safe when a proxy sets them. Without a proxy, any client can send its own values, and your application would log or trust a made-up IP address or host.

So make sure one of these is true:

* Jitar runs behind a proxy that sets these headers and overwrites any values the client sent.
* The `proxied` option is `false`, so Jitar sets the headers itself from the connection.

## Response headers

Jitar adds a few security headers to its responses by itself:

* every response gets `X-Content-Type-Options: nosniff`, so browsers never guess a different content type;
* errors, and the health and worker responses, get `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`. Browsers never render these responses as a page, so nothing in them may load or run, and no other site may show them in a frame;
* function results get `Cache-Control: no-cache` by default (the `rpcCacheControl` option), so a browser or proxy never reuses a result without checking it first. A failed result gets `no-store`.

A function result is yours to change: a header you set on the response [in middleware](./middleware#the-response) replaces the default, for example `Cache-Control: no-store` for sensitive data. Jitar sets no `Content-Security-Policy` on function results, so set one in middleware if a result needs it.

The application files (your pages, scripts and assets) get `Cache-Control: public, max-age=86400` by default (the `fileCacheControl` option), and no other headers than `nosniff`. What else they need depends on your application, so set it at your proxy, for example a `Content-Security-Policy` for your pages.

## HTTPS

Jitar speaks plain HTTP. Run it behind a proxy or load balancer that handles HTTPS, and let that proxy send the `Strict-Transport-Security` (HSTS) header. This header tells browsers to only use HTTPS for your domain from then on.

```txt
Strict-Transport-Security: max-age=31536000
```

Jitar doesn't send it itself, because it doesn't know whether a request came in over HTTPS, or which (sub)domains your application uses.

::: warning
Only add `includeSubDomains` when every subdomain of your domain supports HTTPS. Browsers remember the header for the whole `max-age`, so a mistake locks users out of those subdomains until it expires.
:::

## Cross-origin requests

When your frontend runs on another domain than Jitar, for example `app.example.com` calling `api.example.com`, browsers only allow the calls when Jitar's responses say so with CORS headers. When both run on the same domain, you don't need any of this.

Browsers first send a preflight request (`OPTIONS`) for every function call of the Jitar client, because it sends a JSON body and its own headers. Jitar answers an `OPTIONS` request with a [dry run](./middleware#dry-runs): the request passes the middleware like a normal call, but the function doesn't run. So a single middleware can add the CORS headers to both the preflight and the actual call. A `HEAD` request is a dry run too, so the example recognizes a preflight by its `Access-Control-Request-Method` header.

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

            // The response depends on the origin, also without the CORS headers, so caches keep one per origin
            response.setHeader('Vary', 'Origin');

            return response;
        }

        // A preflight request is a dry run without credentials, answered here so no other middleware rejects it
        const preflight = request.mode === 'dry' && request.getHeader('access-control-request-method') !== undefined;

        const response = preflight
            ? new Response(200)
            : await next();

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

Keep these points in mind:

* **Register it as the first middleware** of the service that receives the calls (the gateway, proxy or standalone service), so it runs before your authentication middleware.
* **Allow the headers the client sends.** The Jitar client sends `content-type`, `x-jitar-data-encoding` and `x-jitar-procedure-version`. Add the headers of your own application, like `authorization`.
* **Expose `x-jitar-content-type`.** The Jitar client reads it to restore booleans, numbers and `null` from a result. Browsers hide it from a cross-origin call unless it is exposed.
* **Never allow every origin (`*`) for an application with users.** Check the origin against a list, like the example does.
* **Cookies need one more header.** When the frontend sends cookies (`credentials: 'include'`), also set `Access-Control-Allow-Credentials: true`, and protect against [cross-site requests](#cross-site-requests).
* **Errors of later middleware don't get the headers.** When a middleware after this one throws, for example because a user is not logged in, the error skips this middleware. The browser then reports a CORS error instead of the status. The call is still refused, but the frontend can't tell why.

## Rate limiting

Jitar has no rate limiting. Add it at your proxy or load balancer, or in middleware on the service that receives external calls.
