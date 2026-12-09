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
* the protected functions and the worker registration, through the [trust key](../deploy/segmentation.html#trusted-clients), when you configure one.

Your application protects what depends on its own logic:

* authentication and authorization of users, [using middleware](#authentication-and-authorization);
* protection against [cross-site requests](#cross-site-requests) when you use cookies;
* the client information in [forwarded headers](#forwarded-headers);
* everything else your functions need, like rate limiting and input that goes beyond the parameter types.

## File access protection

The [repository service](../fundamentals/runtime-services.md#repository) has the role of protecting the access to the application files. It provides two endpoints for requesting files. Both have a different type of access protection.

The first endpoint is for requesting [assets](./assets). By default all files are protected. To make files accessible they must be whitelisted in the [repository configuration](../fundamentals/runtime-services.md#configuration-properties).

```json
{
    "url": "http://repository.example.com:3000",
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

* Set the `SameSite` attribute of the session cookie to `Strict` or `Lax`, so browsers don't send it with requests from other sites (`Lax` still sends it with a GET from a link).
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
When your application has a front end on another domain, check the `Origin` header against a list of allowed origins instead of rejecting all cross-site requests.
:::

## Forwarded headers

Functions and middleware can read the client information from the `X-Forwarded-For`, `X-Forwarded-Host` and `X-Forwarded-Proto` headers, for example to log the IP address of the user or to build a URL.

By default Jitar expects to run behind a proxy (the `proxied` option of the [http configuration](../deploy/http-configuration)), and passes these headers on as it receives them. That is only safe when a proxy sets them. Without a proxy, any client can send its own values, and your application would log or trust a made-up IP address or host.

So make sure one of these is true:

* Jitar runs behind a proxy that sets these headers and overwrites any values the client sent.
* The `proxied` option is set to `false`, so Jitar sets the headers itself from the connection.
