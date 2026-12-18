---
description: Run scripts when a service starts and stops, for example to connect to and disconnect from a database.
---

# Set up and tear down

Set up scripts run when a service starts, before it accepts calls. Tear down scripts run when it stops, after it has stopped accepting calls. Use them to open and close connections, warm caches or run migrations.

## Writing a script

A script is a plain module. Its top-level code is the work:

```ts
// src/setUpDatabase.ts
import { database } from './integrations/database';

await database.connect(process.env.DATABASE_URL);
```

```ts
// src/tearDownDatabase.ts
import { database } from './integrations/database';

await database.disconnect();
```

Declare the module that holds the connection as a [resource](../concepts/resources), so the scripts and all segments use the same instance.

## Registering scripts

List them in the service configuration, relative to the source folder:

```json
{
    "setUp": ["./setUpDatabase"],
    "tearDown": ["./tearDownDatabase"],
    "worker": { "segments": ["orders"] }
}
```

Different services can have different scripts: a gateway usually needs none.

## Order and failure

**Start:**

1. All set up scripts run, **in parallel and in no particular order**.
2. If one fails, the service doesn't start and the process exits. Tear down scripts don't run.
3. The service and its middleware start. If that fails, for example because a worker can't reach its gateway, the tear down scripts run before the process exits, so connections opened in set up are closed again.

**Stop** (on `SIGINT` or `SIGTERM`):

1. The service stops: a worker unregisters from its gateway.
2. All tear down scripts run, in parallel. If one fails, the stop is reported as failed, but the service is stopped.

## Steps that depend on each other

Because scripts in a list run in parallel, put steps that must run in order in one script:

```ts
// src/setUpDatabase.ts
import { database } from './integrations/database';
import { runMigrations } from './integrations/database/migrations';

await database.connect(process.env.DATABASE_URL);
await runMigrations(database);
```
