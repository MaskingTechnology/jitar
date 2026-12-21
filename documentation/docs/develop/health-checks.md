---
description: Write health checks that report whether a service can do its work, so a gateway stops routing calls to unhealthy workers.
---

# Health checks

A health check reports whether a service can do its work, for example whether its database is reachable. A worker that reports unhealthy gets no calls from its gateway until it is healthy again. Monitoring tools can read the same information from the [health endpoints](../deploy/monitoring#health-endpoints).

## Writing a health check

```ts
// src/health/databaseHealthCheck.ts
import type { HealthCheck } from 'jitar';
import { database } from '../integrations/database';

class DatabaseHealthCheck implements HealthCheck
{
    get name(): string { return 'database'; }

    get timeout(): number { return 1000; } // optional, in milliseconds

    async isHealthy(): Promise<boolean>
    {
        try
        {
            await database.ping();

            return true;
        }
        catch
        {
            return false;
        }
    }
}

export default new DatabaseHealthCheck();
```

| Member | Required | Description |
|:--|:--:|:--|
| `name` | ✓ | Unique name, used as the key in the health report. A later check with the same name replaces the earlier one |
| `isHealthy()` | ✓ | Resolves `true` when healthy. A rejection counts as unhealthy |
| `timeout` | | Maximum time in milliseconds. A check that takes longer counts as unhealthy. Without it, the service waits for the check to finish |

The module's default export must be the instance.

## Registering health checks

```json
{
    "healthChecks": ["./health/databaseHealthCheck"],
    "worker": { "gateway": "http://gateway.internal:3000", "segments": ["orders"] }
}
```

Every service type supports health checks.

## How the gateway uses them

The gateway doesn't call the workers' health endpoints. Each worker runs its own checks every `reportInterval` (5 seconds by default) and reports the result to its gateway:

* all checks pass: the worker is **available** and gets calls;
* one or more fail: the worker is **unavailable** and gets no calls until a later report is healthy.

A service is healthy when all of its checks pass, or when it has none. Checks run in parallel, so keep them fast and cheap: they run on every report. See [Load balancing and failover](../deploy/load-balancing).
