---
layout: doc

prev:
    text: Load balancing
    link: /deploy/load-balancing

next:
    text: Runtime options
    link: /deploy/runtime-options

---

# Health checks

The [gateway service](../fundamentals/runtime-services#gateway) determines if a worker still can be used safely by frequently checking its availability status. Health checks provide essential information used to determine worker availability. Jitar has no out-of-the-box health checks, but you can create and add your own. A common use case is for checking database availability. In case a worker can't access its database, we want the gateway to stop using it. Health checks can be added to any of the services.

In this section you'll learn how to create and add your own health checks.

## Creating health checks

Jitar provides an interface you have to implement in order to add a custom check to a service. Let's look at a simple example:

```ts
// src/DatabaseHealthCheck.ts
import { HealthCheck } from 'jitar';

export default class DatabaseHealthCheck implements HealthCheck
{
    constructor(/* ... */) { /* ... */ }

    get name() { return 'database'; }

    get timeout() { return 1000; } // Optional

    async isHealthy(): Promise<boolean> { /* ... */ }
}
```

The health check interface requires a `name` and an `isHealthy` function. The name is used for its registration, and needs to be unique. The `timeout` is optional and sets the maximum time in milliseconds the check may take. A check that takes longer counts as unhealthy. Without a timeout, the service waits until the check has finished.

## Adding health checks

Health check needs to be registered at the service configuration. Only health check instances can be registered. Each instance needs to be exported as default in a separate module file like this:

```ts
// src/defaultDatabaseHealthCheck.ts
import DatabaseHealthCheck from './DatabaseHealthCheck';

const instance = new DatabaseHealthCheck(/* ... */);
export default instance;
```

We can use this module file for the registration at the service:

```json
// services/worker.json
{
    "http": { "host": "localhost", "port": 3000 },
    "healthChecks": ["./databaseHealthCheck"],
    "worker":
    {
        ...
    }
}
```

Once added, the worker will trigger the check automatically. You can also check yourself using the health API. More information on this can be found in the [MONITOR section](../monitor/health).

::: info NOTE
Health checks are defined at the root level of the configuration. This means you can add health checks for all service types. When using external monitoring tools that monitor a cluster, this could be useful.
:::
