---
layout: doc

prev:
    text: Runtime options
    link: /deploy/runtime-options

next:
    text: RPC API
    link: /integrate/rpc-api

---

# Http configuration

The options given here control the behavior of the underlying http server implementation.

The configuration below is only the http part of the [service configuration](../fundamentals/runtime-services.md#basic-configuration).

```json
{
    "http": {
        "host": "localhost",
        "port": 3000,
        "bodyLimit": 204800,
        "proxied": true,
        "fileCacheControl": "public, max-age=86400",
        "rpcCacheControl": "no-cache"
    }
}
```

The following values can be configured:

* host - the host name or IP address other services use to reach this service, for example when a worker registers at its gateway (optional, default `localhost`). Write an IPv6 address in brackets, like `[::1]`
* port - the port the service listens on, from 1 to 65535 (optional, default 3000)
* bodyLimit - the maximum size of the request body in bytes (optional, default 200KB)
* proxied - does the application run behind a proxy (optional, default true)
* fileCacheControl - the `Cache-Control` header for the application files (optional, default `public, max-age=86400`, one day). A failed file response, like a missing file, gets `no-store` instead
* rpcCacheControl - the `Cache-Control` header for function results (optional, default `no-cache`). A failed function result gets `no-store` instead

Together, the host and port make the address of the service: `http://<host>:<port>`. The host is only used in that address: the service always listens on all network interfaces. Set it to a name the other services can resolve, so not `localhost` when they run on other machines or containers. To set the port from an environment variable, leave out the quotes, so the value stays a number: `"port": ${PORT}`.

The service doesn't start when one of the cache control values is not a valid header value, for example because it contains a newline.

Both cache control values are defaults: a `Cache-Control` header set on the response, for example [in middleware](../develop/middleware), replaces them.

::: warning Note
When running Jitar in development, set the `proxied` to `false` to let Jitar generate the `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-For` headers.
:::
