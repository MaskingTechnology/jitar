---
description: Monitor Jitar services with the health endpoints and logs, and choose the right log level.
---

# Monitoring

Every Jitar service has health endpoints and writes logs to standard output. Together with your platform's metrics, they cover most monitoring needs.

## Health endpoints

| Endpoint | Response |
|:--|:--|
| `GET /health/status` | `true` or `false` as plain text: whether all health checks pass |
| `GET /health` | JSON with the result per check, like `{ "database": true, "storage": false }` |

Both always answer with status `200`, also when unhealthy, so check the body. A service without health checks is always healthy.

```bash
curl http://worker-order.internal:3000/health/status
```

A proxy reports the combined health of its gateway and repository. Write the checks themselves as described in [Health checks](../develop/health-checks).

For a container platform probe, use a small command that checks the body, for example:

```bash
test "$(curl -fs http://localhost:3000/health/status)" = "true"
```

## Logging

Jitar writes to the console (standard output and standard error), one line per message:

```txt
[2026-12-18T10:15:02.114Z][INFO] Server started at http://worker-order.internal:3000
[2026-12-18T10:15:02.115Z][INFO] RPC procedures: [order/placeOrder, order/getOrder]
[2026-12-18T10:15:09.871Z][INFO] Ran request: order/placeOrder
```

Collect it with your platform's log collector. Set the level with `--log-level` when starting:

```bash
jitar start --service=services/worker-order.json --log-level=warn
```

| Level | Shows | Includes |
|:--|:--|:--|
| `debug` | Everything | Health requests, worker reports, scheduled tasks, failed calls with a 4xx status |
| `info` (default) | Normal activity and up | Start and stop, served files, function calls, workers added and removed |
| `warn` | Unexpected situations and up | Files that couldn't be served, failed background tasks |
| `error` | Failures and up | Functions that failed with a 5xx status (with stack trace), failed operations |
| `fatal` | Only unrecoverable failures | A service that can't start or stop, failed CLI commands |

`info` logs every call, which is useful at moderate traffic. Use `warn` for busy production services. Use `debug` only for troubleshooting: health reports are frequent.

Errors in functions are logged at the service where they happen, with their stack trace, even though the stack is never sent to the caller.

## Metrics and tracing

Jitar has no built-in metrics or tracing yet; they are on the [roadmap](https://github.com/MaskingTechnology/jitar/blob/main/ROADMAP.md). Until then:

* measure call counts and durations in [middleware](../develop/middleware), and send them to your metrics system;
* propagate a correlation id in a header, set by the first service that receives a call, and pass it on with [`.call(this, ...)`](../concepts/functions#the-request-context);
* use your load balancer's and platform's metrics for traffic and resource use.
