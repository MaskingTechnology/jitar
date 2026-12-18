---
description: Resources are modules whose single instance is shared by all segments in a process, like a database connection pool.
---

# Resources

A resource is a module that holds state for the whole process, like a database connection pool, a cache or a file store client. Declaring a module as a resource guarantees that all segments in the same process use one shared instance of it.

## Why

The build gives every segment its own copy of the modules it contains (`<module>.<segment>.js`), so module-level state in those modules is per segment. That's right for functions, but not for a connection pool that should be opened once in [set up](../develop/setup-and-teardown) and used by every segment the process runs.

A resource is never copied: every import of it, from any segment and from set up and tear down scripts, points to the one shared module. Declaring stateful modules as resources makes that explicit, and keeps it true when the module, or a module next to it, is later added to a segment.

## Declaring resources

Resource files are JSON files in the `resources` folder (configurable in [`jitar.json`](../reference/project-configuration)). Each file is a list of module paths, relative to the source folder:

```json
// resources/database.json
[
    "./integrations/database",
    "./integrations/filestore/client"
]
```

A folder means its `index` module. You can spread resources over several files, for example one per team.

## A typical setup

```ts
// src/integrations/database/index.ts
import { Pool } from 'pg';

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
```

```ts
// src/setUpDatabase.ts
import { pool } from './integrations/database';

await pool.query('SELECT 1'); // fail fast when the database is unreachable
```

```ts
// src/tearDownDatabase.ts
import { pool } from './integrations/database';

await pool.end();
```

```json
// services/worker.json
{
    "setUp": ["./setUpDatabase"],
    "tearDown": ["./tearDownDatabase"],
    "worker": { "segments": ["orders", "inventory"] }
}
```

::: info
A resource is shared within one process. Separate processes, like two workers, each have their own instance. State that must be shared between processes belongs in an external store.
:::

The [resources example](https://github.com/MaskingTechnology/jitar/tree/main/examples/resources) shows a complete setup.
