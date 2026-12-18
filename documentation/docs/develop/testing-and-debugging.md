---
description: Test Jitar functions as plain functions, test distributed behavior locally, and debug with standard Node.js tools.
---

# Testing and debugging

Functions are plain JavaScript, so most testing and debugging needs nothing specific to Jitar.

## Unit tests

Import and call functions directly in any test runner (Vitest, Jest, Node's test runner). Without the build, all imports are local:

```ts
import { describe, it, expect } from 'vitest';
import { sayHello } from '../src/domain/sayHello';

describe('sayHello', () =>
{
    it('greets by name', async () =>
    {
        expect(await sayHello('Jitar')).toBe('Hello, Jitar!');
    });
});
```

Functions that use `this` as the [request context](../concepts/functions#the-request-context) can be called with a request object: `await whoAmI.call(new Request('whoAmI', Version.DEFAULT, new Map(), new Map([['x-user-id', '42']]), 'normal'))`.

## Testing distribution

A unit test runs everything in one process, so it doesn't show problems that only appear when functions run apart, like [copy semantics](../concepts/data-transport#copies-not-references) or classes that can't be rebuilt. To catch them:

1. Run the application in its production shape locally: a gateway and a worker per segment, each with its own service file and port. The `backend` template has an example with a gateway and two workers.
2. Test against it through the [RPC API](../integrate/rpc-api) or the [JavaScript client](../integrate/javascript-client).

Keep one such setup in CI if your application is distributed in production.

## Calling functions by hand

Every public function is reachable over HTTP, which makes exploring easy:

```bash
curl "http://localhost:3000/rpc/domain/sayHello?name=Jitar"
```

```bash
curl -X POST http://localhost:3000/rpc/domain/sayHello \
  -H "content-type: application/json" \
  -d '{"name":"Jitar"}'
```

`curl -I` sends a [dry run](../integrate/rpc-api#dry-runs): it checks that the function exists and the arguments fit, without running it. On start, Jitar logs all functions it serves under `RPC procedures`.

## Debugging

Jitar runs your compiled code as normal Node.js modules, so any debugger works. Start a service with the inspector:

```bash
node --inspect node_modules/jitar/dist/cli.js start --service=services/standalone.json
```

and attach your IDE or Chrome DevTools. Enable source maps in `tsconfig.json` (`"sourceMap": true`) to step through TypeScript. Set breakpoints in the files in `dist`, or rely on source maps to map them back.

For more output, start with `--log-level=debug`. See [Logging](../deploy/monitoring#logging).

## Common problems

| Symptom | Likely cause |
|:--|:--|
| `Function '<name>' from file '<file>' is not async` | A function in a segment is missing `async` |
| `The export '<name>' ... is not a function or a class.` | An arrow function or other variable is listed in a segment |
| `Procedure '<fqn>' not found` | The function is private, misspelled, not in a loaded segment, or not built. Check the `RPC procedures` log line |
| `Request not trusted` | A protected function is called without the right trust key |
| `ClassNotResolvable` | A class instance or custom error is sent, but the class isn't registered in the segment |
| Changes don't show up | The code wasn't recompiled and rebuilt. Run `tsc` and `jitar build`, then restart |
| The frontend calls functions that should run locally | The segment isn't in the Vite plugin's `segments` |

All messages are listed in the [errors reference](../reference/errors).
