---
description: The mental model of Jitar - functions, segments, the build, services and how a remote call travels.
---

# How it works

This page explains the model behind Jitar in one read. The other pages go into detail on each part.

## The four parts

| Part | What it is | Where it lives |
|:--|:--|:--|
| **Function** | An exported `async` function: the unit Jitar can call remotely. Also called a *procedure*. | Your source code |
| **Segment** | A named group of modules that are deployed together, with an access level per function. | `segments/<name>.json` |
| **Build** | `jitar build` turns your compiled code plus segment files into a bundle per segment. | Output in the `target` folder (`./dist`) |
| **Service** | A running Jitar process with one role: standalone, worker, gateway, repository or proxy. | `services/<name>.json` |

Your application code only contains the first one. Segments and services are configuration; the build connects them.

## From source to bundles

`jitar build` reads three things, set in [`jitar.json`](../reference/project-configuration):

* the compiled JavaScript modules in `source` (Jitar works on the output of `tsc`, not on TypeScript);
* the segment files in `segments`;
* the resource files in `resources`.

For every module it writes a version to the `target` folder with rewritten imports:

* An import of a function **in the same segment** stays a local import.
* An import of a function **in another segment** is pointed at a generated *remote implementation*: a function with the same name and parameters that sends a request instead of running the code.
* A module **in a segment** gets a copy per segment (`<module>.<segment>.js`) and a remote version (`<module>.remote.js`).
* A module that is in **no segment** is shared code: it is available to every segment and is never called remotely.
* Modules listed as **resources** are always imported as the one shared module, so all segments in a process use the same instance and state.

It also writes a `<segment>.segment.js` file per segment that describes its functions, versions, access levels and parameters.

```txt
Development: one codebase              Deployment: a bundle per segment
                                        ┌ segment: orders ─────────────┐
src/orders/placeOrder.ts ──imports──┐   │ placeOrder ──local call──┐   │
src/orders/calculateTotal.ts ◄──────┤   │ calculateTotal ◄─────────┘   │
src/inventory/reserveStock.ts ◄─────┘   │ reserveStock (remote) ───────┼──► segment: inventory
                                        └──────────────────────────────┘
```

## From bundles to processes

`jitar start --service=services/<name>.json` starts a process with the role in that file:

| Service | Role |
|:--|:--|
| **standalone** | Runs segments *and* serves application files. One process for everything. |
| **worker** | Runs one or more segments. Can register at a gateway. |
| **gateway** | Single entry point for function calls. Routes each call to a worker that has the function, with load balancing. |
| **repository** | Serves the application's files (assets), like the frontend. |
| **proxy** | Single entry point for browsers: forwards function calls to the gateway and everything else to the repository. |

The same bundles can be deployed in any combination of these services. The application code and the segment files stay the same; only the service files change. See [Services](../concepts/services).

## How a remote call travels

When `placeOrder` on worker A calls `reserveStock`, which runs on worker B:

1. The remote implementation of `reserveStock` creates a request with the function's name (`inventory/reserveStock`), the version and the arguments by parameter name.
2. Worker A serializes the arguments, so class instances, dates, maps and errors survive the trip, and sends the request to its gateway. It adds its trust key, so the call may reach `protected` functions.
3. The gateway runs its middleware, picks an available worker that registered the function (round robin) and forwards the request.
4. Worker B runs its middleware, checks the access level, rebuilds the arguments and runs the function.
5. The result, or the thrown error, travels back the same way and is returned, or thrown, in `placeOrder`.

For the caller it is just `await reserveStock(...)`.

From a browser the flow is the same: the frontend bundle contains a Jitar client that sends calls to the service it was loaded from. External applications can call public functions directly through the [RPC API](../integrate/rpc-api).

## What this means for your code

Because any call may become a remote call, a few rules apply. They are covered in detail on the [Functions](../concepts/functions) and [Data transport](../concepts/data-transport) pages:

* Functions that can be segmented must be exported and `async`, declared with `function` (not as an arrow function).
* Arguments and results are **copies** on the other side. Return what you change.
* Don't keep state in module variables: each process, and each segment, has its own copy. Use a database, or a [resource](../concepts/resources) for state shared within one process.
* Class instances can only be sent when the class is registered in the segments on both sides.

## Glossary

The [glossary](../reference/glossary) defines every term used in this documentation.
