---
description: A recommended folder layout for Jitar applications - configuration, source, domain concepts and tests.
---

# Project structure

Jitar doesn't require a layout beyond the [project configuration](../reference/project-configuration). This is the structure the templates use, extended with what works well for growing applications.

## Project root

```txt
my-app
├─ jitar.json        project configuration
├─ segments/         segment files: what belongs together
├─ services/         service files: how it runs
├─ resources/        resource files: shared state modules (optional)
├─ src/              application code
├─ test/             tests, mirroring src
├─ build/            compiled JavaScript (generated, the "source" for Jitar)
├─ dist/             build output (generated, the "target")
├─ tsconfig.json
└─ package.json
```

Ignore `build` and `dist` in version control.

## Source

```txt
src
├─ domain/           business logic: the functions you put in segments
│  ├─ account/
│  │  ├─ Account.ts
│  │  ├─ createAccount.ts
│  │  ├─ getAccount.ts
│  │  └─ errors/
│  └─ order/
├─ integrations/     databases, mail, storage: wrappers around external systems
├─ middleware/       middleware modules
├─ health/           health check modules
├─ setUp.ts          set up and tear down scripts
├─ tearDown.ts
└─ app/              the frontend (Vite root)
```

Guidelines:

* **A folder per domain concept** (`account`, `order`), as flat as possible.
* **One function per file**, named after the function (`createAccount.ts`). A module is the smallest unit you can place in a segment, and the [FQN](../concepts/functions#names-fqn) is built from the folder and the function name.
* **One data class per file**, named after the class (`Account.ts`).
* **Dependencies point inward:** `app` uses `domain`, `domain` uses `integrations`, never the other way around. The browser must never import `integrations` directly.
* **Versions in the file name** when you keep several versions of a function (`getEmployee.ts`, `getEmployeeV2.ts`), registered under one name with [`as`](../concepts/segments#versions).

## Segments

```txt
segments
├─ account.json
└─ order.json
```

Start with one segment for the backend. Split by domain concept when you need to scale or isolate a part. See [Choosing segments](../concepts/segments#choosing-segments).

## Services

```txt
services
├─ standalone.json       development, and simple production setups
├─ gateway.json
├─ worker-account.json
├─ worker-order.json
├─ repository.json
└─ proxy.json
```

Name each file after its service type, plus the segment for workers. Keep a `standalone.json` even when production is distributed: it runs everything in one process, which keeps development simple. Add an npm script per service:

```json
{
    "scripts": {
        "standalone": "jitar start --service=services/standalone.json",
        "gateway": "jitar start --service=services/gateway.json",
        "worker-account": "jitar start --service=services/worker-account.json"
    }
}
```

## Tests

Mirror the `src` folder in `test`, so the test for `src/domain/account/createAccount.ts` is `test/domain/account/createAccount.spec.ts`. See [Testing and debugging](./testing-and-debugging).
