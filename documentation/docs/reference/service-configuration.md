---
description: Reference for service configuration files - common options, HTTP options and the options of each service type.
---

# Service configuration

A service configuration file tells `jitar start` what to run. It contains exactly one service type, plus common options:

```json
{
    "http": { "host": "worker-order.internal", "port": 3000 },
    "setUp": ["./setUpDatabase"],
    "tearDown": ["./tearDownDatabase"],
    "middleware": ["./middleware/authorization"],
    "healthChecks": ["./health/databaseHealthCheck"],
    "worker":
    {
        "gateway": "http://gateway.internal:3000",
        "segments": ["order"],
        "trustKey": "${JITAR_TRUST_KEY}"
    }
}
```

Unknown properties and wrong types are rejected at start (`Invalid service configuration '<file>'`). A file with no service type fails with `No service configured`, one with more than one with `A service configuration can only have one service type`. [Environment variables](./project-configuration#environment-variables) work like in `jitar.json`.

## Common options

| Option | Type | Description |
|:--|:--|:--|
| `http` | object | [HTTP options](#http) |
| `setUp` | string[] | Modules that run on start. See [Set up and tear down](../develop/setup-and-teardown) |
| `tearDown` | string[] | Modules that run on stop |
| `middleware` | string[] | [Middleware](../develop/middleware) modules, in order of execution |
| `healthChecks` | string[] | [Health check](../develop/health-checks) modules |

Module paths are relative to the source folder; Jitar loads them from the build output and adds `.js` when it's missing.

## http

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `host` | string | `localhost` | The host name or IP address other services use to reach this one, for example when a worker registers at its gateway. Write an IPv6 address in brackets, like `[::1]`. The service always listens on all interfaces |
| `port` | integer | `3000` | The port to listen on, 1–65535 |
| `bodyLimit` | integer | `204800` | The maximum request body size in bytes (200 KB) |
| `proxied` | boolean | `true` | Whether the service runs behind a proxy that sets the `X-Forwarded-*` headers. When `false`, Jitar sets them itself from the connection. See [Forwarded headers](../develop/security#forwarded-headers) |
| `fileCacheControl` | string | `public, max-age=86400` | `Cache-Control` for served files. Failed responses get `no-store` |
| `rpcCacheControl` | string | `no-cache` | `Cache-Control` for function results. Failed calls get `no-store`. A header set in middleware replaces it |

The address of a service is `http://<host>:<port>`. The service doesn't start when a cache control value is not a valid header value.

## standalone

Runs segments and serves files. Has all [repository](#repository) options, plus:

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `segments` | string[] | required | Names of the segments to run |
| `trustKey` | string | | Key that callers of `protected` functions must send in the `X-Jitar-Trust-Key` header. See [Trust keys](../deploy/security#trust-keys) |

Without a `trustKey`, protected functions are as open as public ones.

## worker

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `segments` | string[] | required | Names of the segments to run |
| `gateway` | URL | | The gateway to register at. Without it, the worker works on its own |
| `trustKey` | string | | Protects the `protected` functions, and is sent with calls to other segments and to the gateway. See [Trust keys](../deploy/security#trust-keys) |
| `reportInterval` | integer | `5000` | Milliseconds between state reports to the gateway |

## gateway

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `trustKey` | string | | Required from workers to register, report and unregister |
| `monitorInterval` | integer | `5000` | Milliseconds between checks for unavailable and stopped workers |

Thresholds for the workers' state are set in a separate top-level `remoteWorker` section of the gateway's file:

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `remoteWorker.unavailableThreshold` | integer | `6000` | Milliseconds without a report before a worker is unavailable |
| `remoteWorker.stoppedThreshold` | integer | `18000` | Milliseconds without a report before a worker is removed |

See [Load balancing and failover](../deploy/load-balancing).

## repository

Serves application files, like the frontend. Any kind of file can be served.

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `assets` | string[] | | Glob patterns of the files to serve, relative to `assetRoot`. **Without it, no files are served** |
| `assetRoot` | string | the target folder | Folder of the assets, relative to the target folder, like `./app` |
| `directoryIndex` | string | `index.html` | File served for a folder, like `/` |
| `fallback` | string | | File served when a file is not found, like `index.html` for a single-page app. Must match `assets` |

The asset list is built once at start: restart after adding files. A file is looked up in this order: the exact path, the directory index of that path, the fallback, otherwise `404`.

## proxy

| Option | Type | Default | Description |
|:--|:--|:--|:--|
| `gateway` | URL | required | Where function calls (`/rpc/...`) go |
| `repository` | URL | required | Where all other requests go |
