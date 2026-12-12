---
layout: doc

prev:
    text: Data consistency
    link: /develop/data-consistency

next:
    text: Middleware
    link: /develop/middleware

---

# Set up and tear down

Before an application starts or stops, you might want to do some additional things like connecting and disconnecting the database. For this, Jitar provides hooks for executing set up and tear down scripts.

The scripts can be configured per service in its configuration. Adding these scripts to a standalone configuration looks like this:

```json
{
    "http": { "host": "standalone.example.com", "port": 3000 },
    "setUp": ["./setUpDatabase"],
    "tearDown": ["./tearDownDatabase"],
    "standalone": {}
}
```

Both script are optional, so you are free to use the one or the other, or none at all.

The scripts do not have any specific requirements, so there's nothing special about them. The following example shows a simple set up script.

```ts
// src/setUpDatabase.ts
import { Database } from './Database';

await Database.connect(/* ... */);
```

All this script does is importing dependencies and performing all actions required.

::: warning IMPORTANT
Set up scripts are executed before the service starts. If one of the scripts fails, Jitar will exit.
:::

If all set up scripts succeed, but the service itself fails to start (for example because a worker can't register at its gateway), Jitar runs the tear down scripts before it exits. This way resources opened by the set up scripts, like a database connection, are closed again. When a set up script fails, the tear down scripts are not executed.

The tear down script looks almost the same in this case.

```ts
// src/tearDownDatabase.ts
import { Database } from './Database';

await Database.disconnect();
```

::: warning IMPORTANT
Tear down scripts are executed after the service has stopped. If one of the scripts fails, Jitar will exit.
:::

## Multiple scripts

Both options take a list, so you can configure multiple set up and tear down scripts. The scripts in a list run in parallel, in no specific order. Each script therefore needs to be independent of the others.

When scripts need to run in a specific order, for example connecting a database before seeding it, group them into a single script that performs the steps in the right order.

```ts
// src/setUpDatabase.ts
import { Database } from './Database';
import { seedDatabase } from './seedDatabase';

await Database.connect(/* ... */);
await seedDatabase();
```

```json
{
    "setUp": ["./setUpDatabase"]
}
```
