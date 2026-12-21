---
description: Jitar is a distributed runtime for JavaScript and TypeScript. Write plain async functions, decide by configuration where each one runs.
---

# What is Jitar?

Jitar is a distributed runtime for JavaScript and TypeScript. You write your application as a single codebase of plain functions, and decide by configuration where each part runs: in the browser or in any service. Jitar generates the communication between those parts, so you never write an endpoint or an API client for your own functions.

```ts
// src/domain/sayHello.ts: runs in a service
export async function sayHello(name: string): Promise<string>
{
    return `Hello, ${name}!`;
}
```

```ts
// src/app/App.tsx: runs in the browser
import { sayHello } from '../domain/sayHello';

const message = await sayHello('World'); // a remote call, typed like a local one
```

## The problem it solves

In most projects the lines between client, backend and services are written into the code: endpoints, controllers, API clients, DTOs, serialization and routing, all kept in sync by hand. Moving a function across one of those lines, or splitting a backend into services, means refactoring.

Jitar takes those lines out of your code and puts them in configuration:

| Without Jitar | With Jitar |
|:--|:--|
| Endpoints and controllers for every operation | Plain async functions |
| API clients, request wrappers and error mapping | Regular imports, called like any other function |
| DTOs and manual (de)serialization | Class instances, dates, maps, sets and errors survive the trip |
| Types duplicated across client and services | One set of TypeScript types, end to end |
| Service boundaries fixed before you know where they belong | Boundaries in configuration, changeable at any time |

## A runtime, not a framework

There is no trace of Jitar in your function code: no decorators, base classes or special return types. Jitar works on the output of your build:

1. You group functions into **segments**, deployable pieces of the application.
2. `jitar build` creates a bundle per segment. Calls to a function in the same segment stay local; calls to a function in another segment are replaced with remote calls.
3. At runtime, **services** load the segments and route the remote calls to wherever the function runs.

Read [How it works](./how-it-works) for the full picture.

## When to use Jitar

Jitar fits applications that are expected to grow and change:

* **Full-stack applications** that want end-to-end type safety without an API layer.
* **Modular monoliths** that may need to be split into services later, without knowing up front where the boundaries will be.
* **Applications that need to scale part of their backend**, by running a segment on several workers behind a gateway with load balancing.
* **Backends with external consumers**, because every public function is also reachable through the [RPC API](../integrate/rpc-api).

Jitar is probably not the right fit when:

* you need a public, resource-oriented REST or GraphQL API as your main product contract;
* your services are written in different languages;
* you need streaming, websockets or long-running background jobs as a core part of the communication model (Jitar uses request / response calls).

## Status and requirements

::: warning PRE-1.0
Jitar is pre-1.0. The API and the configuration format may still change between minor versions. Each breaking release comes with a [migration guide](../more/upgrading). This documentation describes Jitar **0.14**.
:::

| Requirement | Version |
|:--|:--|
| Node.js | 22 or higher |
| Module system | ESM only (CommonJS is not supported) |
| TypeScript | Optional. Jitar works on the compiled JavaScript, so compile first |
| Frontend tooling | [Vite](https://vite.dev) 7 or higher, through `@jitar/plugin-vite` |

## Next steps

* [Quick start](./quick-start): create and run a project in a few minutes.
* [How it works](./how-it-works): the mental model behind functions, segments and services.
* [Add Jitar to an existing project](./existing-project).
