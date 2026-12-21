---
description: How the Jitar gateway registers workers, balances calls over them, and stops routing to unhealthy or stopped workers.
---

# Load balancing and failover

The gateway balances function calls over the workers that registered the function, and stops using workers that are unhealthy or gone. Both are automatic once workers have a `gateway` in their configuration.

## Registration

When a worker starts, it:

1. loads its segments;
2. checks that the gateway is reachable;
3. registers its **public and protected** functions at the gateway (private functions are never registered);
4. starts reporting its state every `reportInterval` (default 5000 ms).

When the gateway uses a trust key, registration and reports need the same key; see [Trust keys](./security#trust-keys). On a graceful stop, the worker unregisters.

If the gateway restarts and forgets a worker, the worker registers again on its next report.

## Balancing

The gateway keeps a balancer per function ([FQN](../concepts/functions#names-fqn)). Each call goes to the next **available** worker that registered the function, round robin. Workers with different segments can share functions, for example when a module is in [several segments](../concepts/segments#modules-in-several-segments).

There are no weights or other strategies yet; they are on the [roadmap](https://github.com/MaskingTechnology/jitar/blob/main/ROADMAP.md).

## Worker states

Workers push their state; the gateway never polls them.

| State | Gets calls | When |
|:--|:--:|:--|
| available | ✓ | The last report said healthy, and it was recent |
| unavailable | | The last report said unhealthy, or no report for `unavailableThreshold` ms (default 6000) |
| stopped | | No report for `stoppedThreshold` ms (default 18000). The gateway removes the worker |

The gateway checks the report times every `monitorInterval` ms (default 5000). Change the thresholds with the `remoteWorker` section of the gateway's configuration:

```json
{
    "gateway": { "monitorInterval": 5000 },
    "remoteWorker": { "unavailableThreshold": 6000, "stoppedThreshold": 18000 }
}
```

Keep `unavailableThreshold` above the workers' `reportInterval`, and `stoppedThreshold` above `unavailableThreshold`.

A worker's health is decided by its own [health checks](../develop/health-checks).

## Failover

* A worker that stops reporting, or reports unhealthy, gets no new calls.
* When no worker for a function is available, calls fail with `500 No worker available for procedure '<fqn>'`.
* When the last worker for a function is removed, the function is unknown to the gateway: `404 Procedure '<fqn>' not found`.
* A call that fails on a worker is **not retried** on another one. The error goes back to the caller.

There is a window between a worker dying and the gateway noticing (up to `unavailableThreshold` plus `monitorInterval`). Calls sent to it in that window fail. Run at least two workers per segment for availability, and make functions that change data [idempotent](../develop/state-and-consistency#idempotency) when clients retry.

## Scaling the gateway

The gateway holds its worker registry in memory, and a worker registers at a single gateway. So each gateway routes to its own set of workers, and a cluster has one gateway as its routing point. Keep the gateway light: authentication middleware is fine, heavy work belongs in workers. A process manager or container platform that restarts the gateway quickly covers most failures: workers register again on their next report.
