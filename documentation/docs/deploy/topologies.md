---
description: Deployment topologies for Jitar applications, from a single standalone process to a scaled cluster, with complete service configurations.
---

# Deployment topologies

The same build output can run in any of the shapes below. Only the service configurations differ. Start with the simplest one that meets your needs: every extra process adds cost, latency and moving parts.

## 1. Standalone

One process runs all segments and serves the frontend.

```txt
browser ──► standalone (segments + assets)
```

```json
// services/standalone.json
{
    "http": { "port": 3000 },
    "middleware": ["./middleware/authentication"],
    "standalone":
    {
        "segments": ["account", "order"],
        "assetRoot": "./app",
        "assets": ["index.html", "assets/**/*"],
        "fallback": "index.html"
    }
}
```

**Use it for** development, and for production while one process is enough. You can still run several copies behind your own load balancer when the functions are stateless.

**Keep in mind:** the standalone service has no trust key, so `protected` functions are as open as `public` ones.

## 2. Gateway and workers

A gateway is the entry point for function calls; each worker runs one or more segments.

```txt
browser ──► repository (assets)
browser ──► gateway ──► worker-account (account)
                └─────► worker-order   (order)
```

```json
// services/gateway.json
{
    "http": { "host": "gateway.internal", "port": 3000 },
    "middleware": ["./middleware/authentication"],
    "gateway": { "trustKey": "${JITAR_TRUST_KEY}" }
}
```

```json
// services/worker-account.json
{
    "http": { "host": "worker-account.internal", "port": 3000 },
    "setUp": ["./setUpDatabase"],
    "tearDown": ["./tearDownDatabase"],
    "worker":
    {
        "gateway": "http://gateway.internal:3000",
        "segments": ["account"],
        "trustKey": "${JITAR_TRUST_KEY}"
    }
}
```

```json
// services/repository.json
{
    "http": { "host": "repository.internal", "port": 3000 },
    "repository":
    {
        "assetRoot": "./app",
        "assets": ["index.html", "assets/**/*"],
        "fallback": "index.html"
    }
}
```

**Use it to** isolate segments in their own processes: a crash, a memory leak or a heavy task in one doesn't affect the others, and each can get its own resources.

## 3. Behind a proxy

Add a proxy so browsers see one origin: function calls go to the gateway, everything else to the repository. No CORS needed.

```txt
browser ──► proxy ──► repository
              └─────► gateway ──► workers
```

```json
// services/proxy.json
{
    "http": { "port": 8080 },
    "proxy":
    {
        "gateway": "http://gateway.internal:3000",
        "repository": "http://repository.internal:3000"
    }
}
```

Only the proxy needs to be reachable from the internet. Put the HTTPS-terminating load balancer of your platform in front of it. Your own reverse proxy (nginx, Traefik, a cloud load balancer) can do the same job: route `/rpc/` to the gateway and the rest to the repository.

## 4. Scaled out

Run several workers for the same segment. They register at the same gateway, which balances calls over them.

```txt
browser ──► proxy ──► gateway ──► worker-order  (order)   ×3
                          └─────► worker-account (account) ×1
```

Start more instances of the same worker configuration. Each needs its own reachable `host` and `port`, so set them from the environment:

```json
{
    "http": { "host": "${HOSTNAME}", "port": ${PORT} },
    "worker":
    {
        "gateway": "http://gateway.internal:3000",
        "segments": ["order"],
        "trustKey": "${JITAR_TRUST_KEY}"
    }
}
```

An unquoted `${PORT}` stays a number. See [Load balancing and failover](./load-balancing).

## Choosing a topology

| Need | Topology |
|:--|:--|
| Simplest setup, lowest cost | Standalone |
| Isolate a heavy or critical part | Gateway and workers, with a worker per isolated segment |
| One origin for browsers, small attack surface | Add a proxy |
| More throughput for one part | Scale out the workers of that segment |
| Availability when a worker dies | At least two workers per segment |

Find bottlenecks before splitting: look for functions that are called very often or take long, using your logs or an API monitoring tool. Then move them, and the functions they call most, into their own segment. Measure afterwards: a call between workers costs a network round trip.

## Containers and platforms

Jitar is a Node.js process, so it runs on any container platform, VM or PaaS.

* **One service per container.** Use the same image for all services and pass the service file as the command: `npx jitar start --service=services/worker-order.json`.
* **`host` is the address others use to reach the service,** not the interface it listens on: Jitar always listens on all interfaces. In a cluster, set it to the container's resolvable name, never `localhost`.
* **Configuration from the environment.** Use `${VAR}` in service files and pass values as environment variables, or with `--env-file`.
* **Graceful shutdown.** Jitar stops cleanly on `SIGTERM`: a worker unregisters from its gateway and runs its tear down scripts. Give it a few seconds before a forced kill.
* **Health.** Point the platform's health probe at `GET /health/status` and check that the body is `true`. The status code is always `200`. See [Monitoring](./monitoring).
* **Build once.** Run `tsc`, `jitar build` and the frontend build in the image build, and ship the `dist` folder with `jitar.json`, `segments`, `services` and `node_modules`.

## Environments

Keep environments close to their purpose:

* **Development:** standalone, with `"proxied": false` in the `http` options so Jitar fills in the forwarded headers itself.
* **Test and acceptance:** as close to production as useful. At least one environment should use the production topology, to catch issues that only appear when segments run apart.
* **Production:** the simplest topology that meets your scaling and availability needs.

Set environment-specific values, like hosts and trust keys, through environment variables instead of separate service files.
