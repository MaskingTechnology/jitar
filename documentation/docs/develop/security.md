---
layout: doc

prev:
    text: Validation
    link: /develop/validation

next:
    text: Assets
    link: /develop/assets

---

# Security

We probably do not have to tell you how important this section is. In this section you'll learn what security options Jitar provides and how to add authentication and authorization to a Jitar application.

## Shared responsibility

Jitar is designed to be as lightweight as possible. It takes care of its own security, but leaves the security of your application to you.

Jitar protects what it exposes by itself:

* the application files, through the [repository service](#file-access-protection);
* the protected functions and the worker registration, through the [trust key](../deploy/segmentation.html#trusted-clients), when you configure one;
* its own responses, through [default security headers](#response-headers).

Your application protects what depends on its own logic:

* authentication and authorization of users, [using middleware](#authentication-and-authorization);
* protection against [cross-site requests](#cross-site-requests) when you use cookies;
* the client information in [forwarded headers](#forwarded-headers);
* [HTTPS](#https), and the security headers of your pages, through your proxy;
* access from a front end on another domain, through [CORS](#cross-origin-requests);
* everything else your functions need, like rate limiting and input that goes beyond the parameter types.

## File access protection

The [repository service](../fundamentals/runtime-services.md#repository) has the role of protecting the access to the application files. It provides two endpoints for requesting files. Both have a different type of access protection.

The first endpoint is for requesting [assets](./assets). By default all files are protected. To make files accessible they must be whitelisted in the [repository configuration](../fundamentals/runtime-services.md#configuration-properties).

```json
{
    "http": { "host": "repository.example.com", "port": 3000 },
    "repository":
    {
        "assets": ["*.html", "*.js", "*.css", "assets/**/*"]
    }
}
```

Assets can be whitelisted per file, or by using glob patterns. For example the pattern `assets/**/*` whitelists all files and subfolder files in the assets folder.

The second endpoint is for requesting module files internally used by workers to load their functions. Requesting a module file requires a valid client id provided by the repository at the registration of a worker. The repository only allows requesting files with the .js extension that are placed in the application folder. To prevent any form of information leakage make sure the code does not contain sensitive information (like access keys).

::: tip PRO TIP
To prevent the access of server modules from any client, make sure that all modules are registered in a server [segment](../fundamentals/building-blocks#segments). The repository will provide a remote implementation if a client tries to load the module. Remote implementations do not contain any information other than function and parameter names.
:::

## Authentication and authorization

The easiest way to add auth to your application is [using middleware](./middleware). We recommend separating the implementation of the authentication and authorization process. This enables allocating these tasks to different services in a distributed setup. Our typical setup looks like this.

```ts
import { Middleware, Request, Response, NextHandler } from 'jitar';

export default class Authentication implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        // Get Authorization header
        // Authenticate the user
        // Add user info to the args
    }
}
```

In a distributed setup we register this middleware at the [gateway service](../fundamentals/runtime-services.md#gateway) to make sure a worker only gets called when the user is authenticated. The authorization may depend on attributes gathered during the execution of the function. Therefore we add the authorization middleware to the [worker service](../fundamentals/runtime-services#worker).

```ts
import { Middleware, Request, Response, NextHandler } from 'jitar';

export default class Authorization implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        // Get user info from the args (remove if needed)
        // Authorize the user (RBAC, ABAC, …)
    }
}
```

When using the [standalone service](../fundamentals/runtime-services#standalone) you can add both middleware to the same server. Make sure to register them in the correct order.

## Cross-site requests

Every public function can be called through the [RPC API](../integrate/rpc-api), in three ways:

* `GET /rpc/{ FQN }` with the arguments in the query string;
* `POST /rpc/{ FQN }` with a JSON body;
* `POST /rpc/{ FQN }` with a URL-encoded body, as an HTML form sends it.

The first and the last one are requests a browser sends from any website without asking your server first. A link, an image or a form on another site is enough. When your application identifies users with a cookie, the browser adds that cookie to these requests too. Another site can then call your functions on behalf of a logged-in user. This is known as cross-site request forgery (CSRF).

You don't have to worry about this when your application sends its credentials in a header, like an `Authorization` header with a token. A browser never adds that header to a request from another site.

When you do use cookies, protect your application in one or more of these ways:

* Set the `SameSite` attribute of the session cookie to `Strict` or `Lax`, so browsers don't send it with requests from other sites. `Lax` still sends it when another site links to a function with GET, so `Lax` alone is not enough when a function that changes data can be called with GET: combine it with one of the next two.
* Make sure functions that change data cannot be called with GET, or don't use cookies for them.
* Reject cross-site requests in middleware, before the authentication middleware.

Modern browsers tell where a request comes from in the `Sec-Fetch-Site` header. A middleware can use it to reject requests from other sites.

```ts
import { Forbidden, Middleware, Request, Response, NextHandler } from 'jitar';

export default class CrossSiteProtection implements Middleware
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
```

::: tip TIP
This middleware lets `same-site` requests through, so it trusts every subdomain of your domain, like `blog.example.com` next to `app.example.com`. When one of them is not yours or hosts content of others, or when your front end runs on another domain, check the `Origin` header against a list of allowed origins instead, or use a CSRF token.
:::

## Forwarded headers

Functions and middleware can read the client information from the `X-Forwarded-For`, `X-Forwarded-Host` and `X-Forwarded-Proto` headers, for example to log the IP address of the user or to build a URL.

By default Jitar expects to run behind a proxy (the `proxied` option of the [http configuration](../deploy/http-configuration)), and passes these headers on as it receives them. That is only safe when a proxy sets them. Without a proxy, any client can send its own values, and your application would log or trust a made-up IP address or host.

So make sure one of these is true:

* Jitar runs behind a proxy that sets these headers and overwrites any values the client sent.
* The `proxied` option is set to `false`, so Jitar sets the headers itself from the connection.

## Response headers

Jitar adds a few security headers to its responses by itself:

* every response gets `X-Content-Type-Options: nosniff`, so browsers never guess a different content type;
* errors and the health and worker responses get `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`. Browsers never render these responses as a page, so nothing in them may load or run, and no other site may show them in a frame;
* function results get `Cache-Control: no-cache` by default (the `rpcCacheControl` option of the [http configuration](../deploy/http-configuration)), so a browser or proxy never reuses a result without checking it first. A failed result gets `no-store`.

A function result is yours to change: a header you set on the response [in middleware](./middleware) replaces the default, for example `Cache-Control: no-store` for sensitive data. Jitar sets no `Content-Security-Policy` on function results, so set one in middleware if a result needs it.

The application files (your pages, scripts and assets) get `Cache-Control: public, max-age=86400` by default (the `fileCacheControl` option of the [http configuration](../deploy/http-configuration)), and no other headers than `nosniff`. What else they need depends on your application, so set it at your proxy, for example a `Content-Security-Policy` for your pages.

### HTTPS

Jitar speaks plain HTTP. Run it behind a proxy or load balancer that handles HTTPS, and let that proxy send the `Strict-Transport-Security` (HSTS) header. This header tells browsers to only use HTTPS for your domain from then on.

```
Strict-Transport-Security: max-age=31536000
```

Jitar doesn't send it itself, because it doesn't know whether a request came in over HTTPS, or which (sub)domains your application uses.

::: warning
Only add `includeSubDomains` when every subdomain of your domain supports HTTPS. Browsers remember the header for the whole `max-age`, so a mistake locks users out of those subdomains until it expires.
:::

### Cross-origin requests

When your front end runs on another domain than Jitar, for example `app.example.com` calling `api.example.com`, browsers only allow the calls when Jitar's responses say so with CORS headers. When both run on the same domain, you don't need any of this.

Browsers first send a preflight request (`OPTIONS`) for every function call of the Jitar client, because it sends a JSON body and its own headers. Jitar answers an `OPTIONS` request with a dry run: the request passes the middleware like a normal call, but the function doesn't run. So a single middleware can add the CORS headers to both the preflight and the actual call. A `HEAD` request is a dry run too, so the example recognizes a preflight by its `Access-Control-Request-Method` header.

```ts
import { Middleware, Request, Response, NextHandler } from 'jitar';

const ALLOWED_ORIGINS = ['https://app.example.com'];

export default class CrossOriginAccess implements Middleware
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
```

Keep these points in mind:

* **Register it as the first middleware** of the service that receives the calls (the [gateway](../fundamentals/runtime-services.md#gateway), or the [standalone service](../fundamentals/runtime-services#standalone)), so it [runs](./middleware#adding-middleware) before your authentication middleware.
* **Allow the headers the client sends.** The Jitar client sends `content-type`, `x-jitar-data-encoding` and `x-jitar-procedure-version`. Add the headers of your own application, like `authorization`.
* **Expose `x-jitar-content-type`.** The Jitar client reads it to restore booleans, numbers and `null` from a result. Browsers hide it from a cross-origin call unless it is exposed.
* **Never allow every origin (`*`) for an application with users.** Check the origin against a list, like the example does.
* **Cookies need one more header.** When the front end sends cookies (`credentials: 'include'`), also set `Access-Control-Allow-Credentials: true`, and protect against [cross-site requests](#cross-site-requests).
* **Errors of later middleware don't get the headers.** When a middleware after this one throws, for example because a user is not logged in, the error skips this middleware. The browser then reports a CORS error instead of the status. The call is still refused, but the front end can't tell why.
