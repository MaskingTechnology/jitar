---
description: Segments group modules into deployable pieces and set the access level, version and name of each function.
---

# Segments

A segment is a named group of modules that are deployed together. Segments are how you split an application: a function in another segment is called remotely, a function in the same segment locally. Segments are pure configuration, so changing them never changes your code.

## Defining a segment

Each segment is a JSON file in the `segments` folder (configurable in [`jitar.json`](../reference/project-configuration)). The file name is the segment name: `segments/orders.json` defines the segment `orders`.

```json
// segments/orders.json
{
    "./orders/placeOrder": { "placeOrder": { "access": "public" } },
    "./orders/calculateTotal": { "calculateTotal": {} },
    "./orders/Order": { "default": {} }
}
```

The structure mirrors an import statement:

* the **key** is a module path, relative to the source folder. No extension is needed; a folder means its `index` module;
* inside it, every **export** to include: a named export or `default`;
* per export, the options below.

The complete schema is in the [segment configuration reference](../reference/segment-configuration).

## Options per function

| Option | Values | Default | Purpose |
|:--|:--|:--|:--|
| `access` | `private`, `protected`, `public` | `private` | Who may call the function from outside the segment |
| `version` | `major[.minor[.patch]]` | `0.0.0` | Run several versions side by side |
| `as` | a name | the declared name | Register the function under another name |

## Access levels

| Level | Callable from | Typical use |
|:--|:--|:--|
| `private` | Only its own segment | Internal steps of a process |
| `protected` | Other segments of the application, and clients that send the trust key | Backend functions that the browser must not call |
| `public` | Anyone who can reach the service | Functions the frontend or external applications call |

How it works:

* A **private** function is never registered at a gateway. A call from another segment fails with `403 Procedure '<fqn>' is not accessible`; a call from outside gets `404`, as if it doesn't exist.
* A **protected** function requires the `X-Jitar-Trust-Key` header to match the `trustKey` of the worker that runs it. Workers add their own trust key to every call they make, so calls between segments of the same application pass. Others get `401 Request not trusted`.
* A **public** function is open to every caller. Protect it with [authentication middleware](../develop/security#authentication-and-authorization) where needed.

::: danger CONFIGURE A TRUST KEY
`protected` only protects when the worker has a `trustKey`. Without one, every request without a trust key header is accepted, so protected functions are as open as public ones. The standalone service has no trust key at all. Configure a trust key on every worker that runs protected functions and that can be reached by untrusted clients. See [Trust keys](../deploy/security#trust-keys).
:::

## Versions

Run several versions of a function side by side, for example to keep old clients working during a breaking change:

```ts
// src/domain/getEmployee.ts
export async function getEmployee(id: string): Promise<EmployeeV1> { /* … */ }
export async function getEmployeeV2(id: string): Promise<EmployeeV2> { /* … */ }
```

```json
{
    "./domain/getEmployee":
    {
        "getEmployee": { "access": "public", "version": "1.0.0" },
        "getEmployeeV2": { "access": "public", "version": "2.0.0", "as": "getEmployee" }
    }
}
```

Both are now versions of `domain/getEmployee`. Callers pick a version with the `X-Jitar-Procedure-Version` header. Jitar runs the exact version, or else the closest lower one; without a header it asks for `0.0.0`.

Code inside the application always calls the version it imports. Versions mostly matter to external callers of the [RPC API](../integrate/rpc-api).

Rules:

* Each version of a function may only be registered once (`DuplicateImplementation` at build time).
* When a function is in several segments, it must have the same versions, access levels and names in all of them (`ConflictingProcedure` at build time).

## Names

The `as` option registers a function under another name. Use it to group versions, as above, or to make names unique when two modules in the same folder export the same name. The name is part of the function's [FQN](./functions#names-fqn).

## Classes

Classes have no access level or version, but they can be listed to make their instances transportable:

```json
{
    "./account/Account": { "default": {} }
}
```

List a class in every segment that sends or receives its instances. Without this, sending an instance fails. See [Data transport](./data-transport#class-instances).

## Modules in several segments

A module can be part of more than one segment. Each segment then runs its own copy, so calls to it stay local in all of them. This is useful for small, frequently used functions.

A module can't be split: all exports of a module that are listed belong to the segments that list the module. Put functions that may need to go separate ways in separate modules.

## Modules in no segment

Modules that are not listed in any segment are shared code: they are available to every segment and to the frontend, and are never called remotely. Utilities, types and helpers usually belong here.

::: warning
Shared modules have no access control. In a frontend build they are included in the browser bundle. Don't put secrets or backend-only logic in modules that are not in a segment.
:::

## Choosing segments

Start with one segment for the backend. Add segments only for a reason:

* **Scale** a part of the application separately (a heavy report, a busy API).
* **Isolate** a part for reliability or security (payments, admin functions).
* **Deploy** a part independently or on different hardware.

Because segments are configuration, splitting later is cheap. Running more processes is not, so fewer segments usually means lower cost and latency. See [Deployment topologies](../deploy/topologies).
