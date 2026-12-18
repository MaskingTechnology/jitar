---
description: The five Jitar service types (standalone, worker, gateway, repository, proxy), what each does and how they combine.
---

# Services

A service is a running Jitar process with one role. You start one with a service configuration file:

```bash
jitar start --service=services/worker-orders.json
```

The file names exactly one service type. The same build output can run as any combination of services, so the deployment shape is a matter of configuration. All options are in the [service configuration reference](../reference/service-configuration).

## Service types

| Type | Runs functions | Serves files | Use it for |
|:--|:--:|:--:|:--|
| [standalone](#standalone) | ✓ | ✓ | Development, and production while one process is enough |
| [worker](#worker) | ✓ | | Running segments in a cluster |
| [gateway](#gateway) | (routes) | | One entry point for function calls, with load balancing |
| [repository](#repository) | | ✓ | Serving application files, like the frontend, in a cluster |
| [proxy](#proxy) | (forwards) | (forwards) | One entry point for browsers in front of a cluster |

### Standalone

Runs segments and serves application files in a single process. It is a worker and a repository in one.

```json
{
    "http": { "port": 3000 },
    "standalone":
    {
        "segments": ["default"],
        "assets": ["index.html", "assets/**/*"]
    }
}
```

Like a worker, it protects its `protected` functions with a `trustKey`. Without one, they are as open as `public` ones. See [Trust keys](../deploy/security#trust-keys).

### Worker

Runs one or more segments. On its own it answers function calls directly; with a `gateway` URL it registers its public and protected functions at that gateway and reports its health to it on an interval.

```json
{
    "http": { "host": "worker-orders.internal", "port": 3000 },
    "worker":
    {
        "gateway": "http://gateway.internal:3000",
        "segments": ["orders"],
        "trustKey": "${JITAR_TRUST_KEY}"
    }
}
```

A worker that is given a call for a function it doesn't have forwards it to its gateway. Calls from one of its functions to a function in another segment also go through the gateway.

### Gateway

The single entry point for function calls in a cluster. Workers register at the gateway; the gateway routes each call to an available worker that has the function, round robin. A worker that stops reporting, or reports that it is unhealthy, gets no calls. See [Load balancing and failover](../deploy/load-balancing).

```json
{
    "http": { "host": "gateway.internal", "port": 3000 },
    "gateway": { "trustKey": "${JITAR_TRUST_KEY}" }
}
```

The gateway's trust key protects worker registration: only workers with the same key can register, report or unregister.

### Repository

Serves the application's files (the *assets*). Any kind of file can be an asset; the most common use is the frontend: HTML, scripts, styles and images. Only files that match the `assets` patterns are served; everything else is a `404`.

```json
{
    "http": { "port": 3000 },
    "repository":
    {
        "assetRoot": "./app",
        "assets": ["index.html", "assets/**/*"],
        "fallback": "index.html"
    }
}
```

### Proxy

The single entry point for browsers. It forwards function calls (`/rpc/...`) to a gateway and all other requests to a repository, so the frontend and its function calls share one origin.

```json
{
    "http": { "port": 80 },
    "proxy":
    {
        "gateway": "http://gateway.internal:3000",
        "repository": "http://repository.internal:3000"
    }
}
```

## Combining services

The services combine into a few common setups. Each step adds services; the application code and segment files stay the same.

| Setup | Use it for | How a call travels |
|:--|:--|:--|
| [Standalone](../deploy/topologies#_1-standalone) | Development, and production while one process is enough. The simplest and cheapest setup | browser → standalone |
| [Gateway and workers](../deploy/topologies#_2-gateway-and-workers) | Isolating a heavy or critical part, so it can't slow down or take down the rest | browser → gateway → worker; files come from a repository |
| [Behind a proxy](../deploy/topologies#_3-behind-a-proxy) | One origin for browsers (no CORS), with only one service reachable from the internet | browser → proxy → gateway → worker; the proxy gets files from a repository |
| [Scaled out](../deploy/topologies#_4-scaled-out) | More throughput for a busy part, and staying available when a worker stops | as behind a proxy, with several workers per segment; the gateway spreads calls over them |

Start with standalone. Move to a cluster when you need to scale or isolate segments. [Deployment topologies](../deploy/topologies) shows each setup with a diagram and its service files.

## Common options

Every service configuration can also contain:

| Option | Purpose |
|:--|:--|
| `http` | Host, port and other options of the service. See [HTTP options](../reference/service-configuration#http) |
| `middleware` | Modules that intercept incoming function calls. See [Middleware](../develop/middleware) |
| `healthChecks` | Modules that report the service's health. See [Health checks](../develop/health-checks) |
| `setUp` / `tearDown` | Scripts that run on start and stop. See [Set up and tear down](../develop/setup-and-teardown) |

## Lifecycle

On start, a service runs its set up scripts, then starts the service and its middleware. A worker loads its segments and registers at its gateway. On `SIGINT` or `SIGTERM` it stops gracefully: it unregisters, stops, and runs its tear down scripts. A second signal stops the process immediately.
