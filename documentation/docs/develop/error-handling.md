---
description: Throw and catch errors across segments, map them to status codes with Jitar's error classes, and keep them transportable.
---

# Error handling

Errors work like in any JavaScript application: throw them in a function, catch them in the caller. When the function runs in another segment, the error travels back and is thrown at the caller.

```ts
try
{
    await createAccount(name, email);
}
catch (error)
{
    if (error instanceof EmailAlreadyUsed)
    {
        // handle it
    }

    throw error;
}
```

## Status codes

For calls from outside, like the browser or the [RPC API](../integrate/rpc-api), the error's class decides the response status. Jitar provides a class per common status:

| Class | Status | Default message |
|:--|:--:|:--|
| `BadRequest` | 400 | Invalid request |
| `Unauthorized` | 401 | Unauthorized |
| `PaymentRequired` | 402 | Payment required |
| `Forbidden` | 403 | Forbidden |
| `NotFound` | 404 | Not found |
| `Teapot` | 418 | I'm a teapot |
| `ServerError` | 500 | Server error |
| `NotImplemented` | 501 | Not implemented |
| `ServiceUnavailable` | 503 | Service unavailable |

Any other error gets status `500`. Subclasses keep the status of their base class. All classes are exported by `jitar` and `jitar/client`.

## Your own error classes

Build your own errors on top of Jitar's, and use those in your application:

```ts
// src/domain/account/errors/AccountNotFound.ts
import { NotFound } from 'jitar';

export default class AccountNotFound extends NotFound
{
    #id: string;

    constructor(id: string)
    {
        super(`Account ${id} not found`);

        this.#id = id;
    }

    get id(): string { return this.#id; }
}
```

This keeps Jitar in a few files only: to [move away from Jitar](../more/migrate-away), you only change the base classes.

To arrive as the same class at the caller, an error class follows the same rules as any [transported class](../concepts/data-transport#class-instances):

* **Register it** in the segments that throw it and the segments that catch it:

  ```json
  { "./domain/account/errors/AccountNotFound": { "default": {} } }
  ```

  A common setup is a separate `errors` segment that every worker loads next to its own segments. See the [error handling example](https://github.com/MaskingTechnology/jitar/tree/main/examples/error-handling).
* **Make its data readable:** constructor parameters need a public field or getter with the same name, like `id` above.

## What the caller receives

| Caller | Receives |
|:--|:--|
| Code in another segment, the browser client | The error, rebuilt as the same class, with its message and cause |
| RPC API, without the serialized encoding | The status code and the error message as plain text |

The stack trace is never sent.

::: warning ERROR MESSAGES ARE PUBLIC
The message of every error is sent to the caller, also for unexpected errors with status 500, like a failing database query. Don't put secrets or internal details in messages. Catch errors from libraries at the edge of your integrations and throw your own errors instead.
:::

## Errors from Jitar itself

Some requests fail before your function runs:

| Status | Message | Cause |
|:--:|:--|:--|
| 400 | `Unknown parameter '<name>'` | An argument that isn't a parameter of the function |
| 400 | `Missing value for parameter '<name>'` | A required argument is missing |
| 400 | `Invalid value for parameter '<name>'` | A rest parameter that isn't an array |
| 400 | `Invalid version number '<version>'` | A malformed version header |
| 401 | `Request not trusted` | A protected function, called without the right trust key |
| 403 | `Procedure '<fqn>' (v<version>) is not accessible` | A private function, called from another segment |
| 404 | `Procedure '<fqn>' not found` | Unknown or private function, or no matching version |
| 500 | `No worker available for procedure '<fqn>'` | All workers for the function are unavailable |
| 503 | `Server is not started` | The service is starting or stopping |

The [errors reference](../reference/errors) lists all build, configuration and runtime errors.

## Saga-style compensation

When a process spans several segments, a database transaction can't cover it. Catch the error and undo the steps that succeeded. See [State and consistency](./state-and-consistency#data-consistency).
