---
description: Rules for writing functions that Jitar can distribute - exports, async, parameters, names (FQN), the request context and statelessness.
---

# Functions

Functions are the building blocks of a Jitar application. Any function that is listed in a [segment](./segments) can be called remotely; Jitar calls such a function a **procedure**.

```ts
// src/domain/account/getAccount.ts
export async function getAccount(id: string): Promise<Account>
{
    return database.findAccount(id);
}
```

## Rules

A function that is listed in a segment must be:

1. **Exported**, as a named or a default export. Re-exports (`export { getAccount } from './getAccount'`) are followed to the declaration.
2. **`async`**. A remote call always returns a promise, so the function must too. The build fails with `Function '<name>' from file '<file>' is not async` otherwise.
3. **A function declaration.** Arrow functions and function expressions assigned to a variable (`export const f = async () => {}`) can't be listed in a segment. The build fails with `The export '<name>' from file '<file>' is not a function or a class.` You can still use them anywhere inside your code.
4. **Stateless.** Don't depend on module-level variables that change. See [Statelessness](#statelessness).

Functions that are *not* listed in a segment are ordinary code. These rules don't apply to them.

## Exports

All of these work:

```ts
export async function sayHello(name: string): Promise<string> { /* … */ }
```

```ts
async function sayHello(name: string): Promise<string> { /* … */ }
export default sayHello;
```

```ts
// several functions in one module
async function sayHello(name: string): Promise<string> { /* … */ }
async function sayHi(name: string): Promise<string> { /* … */ }

export { sayHello as default, sayHi };
```

An anonymous default export (`export default async function () {}`) gets the file name as its name.

::: tip ONE FUNCTION PER MODULE
A module is the smallest unit that can be placed in a segment: all its functions go to the same segment. One function per module keeps every option open, and is easy for people and tools to navigate.
:::

## Names (FQN)

Every procedure has a **fully qualified name** (FQN): the **folder** of its module relative to the source folder, plus the function name. The file name itself is not part of it.

| Module (relative to `source`) | Export | FQN |
|:--|:--|:--|
| `domain/account/getAccount.js` | `getAccount` | `domain/account/getAccount` |
| `domain/greetings.js` | `sayHi` | `domain/sayHi` |
| `domain/greetings.js` | `default` (declared as `sayHello`) | `domain/sayHello` |
| `domain/account/index.js` | `default` | `domain/account` |
| `domain/account/index.js` | `findAccounts` | `domain/account/findAccounts` |
| `sayHello.js` (in the source root) | `sayHello` | `sayHello` |

So two functions with the same name in the same folder get the same FQN. Name the file after the function, or give one of them another name with the `as` option of the segment entry, unless they are [versions](./segments#versions) of the same function.

The FQN has no leading slash. It identifies the function in segment files, in logs, in the gateway's routing and in the [RPC API](../integrate/rpc-api) (`/rpc/domain/account/getAccount`).
## Parameters

Arguments are sent by **parameter name**, so the names are part of the function's contract.

| Form | Example | Supported |
|:--|:--|:--|
| Named | `(name: string)` | Yes |
| Optional / default value | `(name = 'World')` | Yes. The argument may be left out |
| Rest | `(...names: string[])` | Yes. Sent as an array under the name `...names` |
| Object destructuring | `({ name, city }: Person)` | Yes, including nested and renamed (`{ name: label }`) |
| Array destructuring | `([first, second]: string[])` | Yes |
| Computed keys | `({ [key]: value })` | No |
| Array holes | `([, second])` | No |

Destructured parameters are flattened: `({ name, city })` takes the arguments `name` and `city`. A renamed property uses the property key, not the local name.

Arguments and return values can be anything Jitar can [transport](./data-transport): primitives, plain objects, arrays, dates, maps, sets, errors, typed arrays and registered classes. Functions and symbols can't be sent.

Jitar checks the argument *names*: an unknown argument fails with `400 Unknown parameter`, a missing required one with `400 Missing value for parameter`. It does not check the *types*. See [Validation](../develop/validation).

## Calling functions

Import and `await` them like any async function:

```ts
import { getAccount } from './getAccount';

export async function renameAccount(id: string, name: string): Promise<Account>
{
    const account = await getAccount(id);
    // …
}
```

Imports don't need a file extension: the build adds `.js`, or `/index.js` for a folder.

Whether `getAccount` runs locally or remotely is decided by the segment configuration and the build, not by this code.

## The request context

A procedure runs with the incoming request as `this`. It gives access to the request's headers and arguments, for example to read a header set by [middleware](../develop/middleware):

```ts
import type { Request } from 'jitar';

export async function whoAmI(this: Request): Promise<string>
{
    return this.getHeader('x-user-id') ?? 'anonymous';
}
```

To pass the incoming headers on to a function in another segment, call it with the request as `this`:

```ts
export async function placeOrder(this: Request, items: Item[]): Promise<Order>
{
    // the headers of this request (like Authorization) go along with the call
    await reserveStock.call(this, items);
    // …
}
```

A plain call (`await reserveStock(items)`) starts a new request without the caller's headers. Jitar always adds the trust key of the process to calls between segments.

::: warning LOCK-IN
`this: Request` ties a function to Jitar. Prefer passing what a function needs as arguments, or let middleware add it as an [optional argument](../develop/middleware#optional-arguments), and use `this` only where headers must travel along.
:::

## Statelessness

A segmented function can run in any process, and in several at once. Module-level state is not shared between them:

```ts
let counter = 0;

export async function count(): Promise<number>
{
    return ++counter; // each process, and each segment, counts on its own
}
```

Keep state in a database or another shared store. See [State and consistency](../develop/state-and-consistency).

## Performance

A call between segments is a network call. A call within a segment is a normal function call, but still `async`. Keep functions that are only used inside a segment synchronous when they don't need to be async, and group functions that call each other a lot in the same segment.
