---
description: How arguments and results travel between segments - supported types, copy semantics, class instances, errors and limits.
---

# Data transport

When a function runs in another segment, its arguments and its result are serialized, sent and rebuilt on the other side. Jitar's serializer handles far more than JSON, but the other side always gets a **copy**.

## Supported types

| Type | Notes |
|:--|:--|
| `string`, `number`, `boolean`, `null`, `undefined` | `NaN` and `Infinity` become `null` |
| `bigint` | |
| Plain objects and arrays | Nested to a depth of 256 |
| `Date` | An invalid date becomes `null` |
| `Map`, `Set` | Keys and values are serialized too |
| `RegExp`, `URL` | |
| Typed arrays (`Uint8Array`, `Float64Array`, …) and `Buffer` | A `Buffer` becomes a `Uint8Array` in the browser |
| `Temporal` types | When the runtime supports `Temporal` |
| Errors | Built-in errors and registered error classes. See [Errors](#errors) |
| Class instances | When the class is registered. See [Class instances](#class-instances) |

Not supported: functions, symbols, `WeakMap`, `WeakSet`, promises, and objects with circular references (`CyclicReferenceFound`). An object that appears twice, without a cycle, arrives as two separate copies.

## Copies, not references

The receiving function gets a copy. Changes to it are not visible to the caller:

```ts
export async function rename(person: Person): Promise<void>
{
    person.name = 'Tarzan'; // changes the copy only, when this runs in another segment
}
```

The code behaves differently depending on where it runs, which is exactly what you want to avoid. Return what you change, and use the result:

```ts
export async function rename(person: Person): Promise<Person>
{
    return { ...person, name: 'Tarzan' };
}

person = await rename(person);
```

Immutable data makes this hard to get wrong. Classes with a constructor and getters, as below, are a good fit.

## Class instances

Instances of your own classes arrive as instances of the same class, with their methods. Two conditions:

1. **The class is registered** in every segment that sends or receives it, by listing its export in the segment file:

   ```json
   { "./account/Account": { "default": {} } }
   ```

   Sending an instance of a class that isn't registered fails (`ClassNotResolvable`); it is not silently sent as a plain object.

2. **Its state can be rebuilt** from the outside. Jitar reads the instance and calls the constructor again:
   * each **constructor parameter** is read from a public field or getter with **the same name**;
   * other public fields, and getters that have a matching setter, are set after construction.

```ts
// src/account/Account.ts
export default class Account
{
    #id: string;
    #name: string;
    email?: string; // public field: sent and set after construction

    constructor(id: string, name: string)
    {
        this.#id = id;
        this.#name = name;
    }

    get id(): string { return this.#id; }     // matches constructor parameter "id"
    get name(): string { return this.#name; } // matches constructor parameter "name"
}
```

What doesn't travel:

* private (`#`) fields that have no getter matching a constructor parameter;
* properties that are only assigned in the constructor, without a field declaration;
* static members.

::: tip
Use JavaScript private fields (`#name`) instead of TypeScript's `private` keyword: TypeScript's private fields are ordinary public fields at runtime, so they would be sent.
:::

## Errors

A thrown error is sent back to the caller and thrown there:

* Built-in errors (`Error`, `TypeError`, `RangeError`, …) keep their type, message and cause.
* Custom error classes arrive as instances of the same class when the class is registered like any other class. List your error classes in the segments that throw and catch them.
* The **stack trace is never sent**: it would expose file paths and code structure.

See [Error handling](../develop/error-handling).

## External callers

Callers of the [RPC API](../integrate/rpc-api) that don't use Jitar get plain JSON by default. Class instances are then sent as plain objects with their public fields; values behind getters are left out. Send the `X-Jitar-Data-Encoding: serialized` header to get the full serialized format.

## Limits

| Limit | Value |
|:--|:--|
| Nesting depth | 256 levels (`MaximumDepthExceeded`, or `400` for incoming data) |
| Request body | 200 KB by default, see `bodyLimit` in the [HTTP options](../reference/service-configuration#http) |
| Circular references | Not allowed |
