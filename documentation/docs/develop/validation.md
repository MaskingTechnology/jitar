---
description: What Jitar checks on incoming arguments (names, presence) and how to validate values in your application.
---

# Validation

Jitar checks the **shape** of a call, not the **values**. Validating values is up to your application.

## What Jitar checks

For every call from outside a process, before the function runs:

| Check | Failure |
|:--|:--|
| Every argument matches a parameter name | `400 Unknown parameter '<name>'` |
| Every required parameter has a value | `400 Missing value for parameter '<name>'` |
| A rest parameter gets an array | `400 Invalid value for parameter '<name>'` |
| The data isn't nested deeper than 256 levels | `400` |
| The body is within `bodyLimit` (200 KB by default) | `413` |

## What Jitar doesn't check

**Types and values.** TypeScript types disappear at runtime, so a function typed `(age: number)` can receive the string `"42"`, for example through a `GET` request where all query values are strings. Any public function can be called by anyone who can reach the service, with any value.

Validate every public function's input before you use it.

## Validating in the function

The most direct way, and the one that keeps working wherever the function runs:

```ts
import { BadRequest } from 'jitar';

export async function createAccount(name: string, email: string): Promise<Account>
{
    if (typeof name !== 'string' || name.length === 0 || name.length > 100)
    {
        throw new BadRequest('Invalid name');
    }

    if (typeof email !== 'string' || EMAIL_PATTERN.test(email) === false)
    {
        throw new BadRequest('Invalid email address');
    }
    // …
}
```

A schema library (like Zod, Valibot or ArkType) keeps the rules in one place:

```ts
import { z } from 'zod';
import { BadRequest } from 'jitar';

const input = z.object({ name: z.string().min(1).max(100), email: z.email() });

export async function createAccount(name: string, email: string): Promise<Account>
{
    const result = input.safeParse({ name, email });

    if (result.success === false)
    {
        throw new BadRequest(result.error.issues[0].message);
    }
    // …
}
```

## Validating in middleware

When the rules can be looked up by function name, middleware can validate every call in one place, before it reaches the function:

```ts
import { BadRequest } from 'jitar';
import type { Middleware, NextHandler, Request, Response } from 'jitar';
import { schemas } from './schemas'; // a map from FQN to schema

class Validation implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const schema = schemas[request.fqn];

        if (schema !== undefined && schema.safeParse(Object.fromEntries(request.args)).success === false)
        {
            throw new BadRequest('Invalid arguments');
        }

        return next();
    }
}

export default new Validation();
```

Middleware only runs for calls that arrive at a service, not for calls within a process. Validation in the function covers both.
