---
description: Call public Jitar functions from any application or language over HTTP - URLs, arguments, versions, results, errors and dry runs.
---

# RPC API

Every public function is available over HTTP, so applications that don't use Jitar, in any language, can call it. Jitar uses the same endpoints for its own communication.

```bash
curl "http://localhost:3000/rpc/domain/sayHello?name=World"
# Hello, World!
```

Send calls to a standalone service, a gateway, a proxy, or a worker directly. The full list of endpoints and headers is in the [HTTP API reference](../reference/http-api).

## The URL

```txt
/rpc/{fqn}
```

The [FQN](../concepts/functions#names-fqn) is the folder of the function's module, relative to the source folder, plus the function name: `src/domain/sayHello.ts` → `domain/sayHello`. On start, Jitar logs every function it serves under `RPC procedures`.

## Arguments

Arguments are sent **by parameter name**.

**GET**, with a query string. All values arrive as strings:

```http
GET /rpc/domain/sayHello?name=World HTTP/1.1
```

**POST**, with a JSON body. Keeps types like numbers, booleans, arrays and objects:

```http
POST /rpc/domain/createAccount HTTP/1.1
content-type: application/json

{ "name": "Ada", "email": "ada@example.com", "age": 36 }
```

**POST**, with a form body (`application/x-www-form-urlencoded`). Values are strings, like with GET.

How parameters map to argument names:

| Parameter | Arguments |
|:--|:--|
| `(name: string)` | `name` |
| `(name = 'World')` | `name`, optional |
| `({ name, city }: Person)` | `name` and `city` |
| `({ name: label }: Person)` | `name` (the property key) |
| `([first, second]: string[])` | `first` and `second` |
| `(...names: string[])` | `...names`, an array, so use JSON: `{ "...names": ["Ada", "Alan"] }` |

An unknown argument gives `400 Unknown parameter`, a missing one `400 Missing value for parameter`. Types are not checked: validate them in the function. See [Validation](../develop/validation).

## Versions

Pick a [version](../concepts/segments#versions) with a header:

```http
GET /rpc/domain/getEmployee?id=42 HTTP/1.1
x-jitar-procedure-version: 2.0.0
```

Jitar runs the exact version or the closest lower one. Without the header it asks for `0.0.0`, the lowest version. Versions have one to three numbers: `2`, `2.1` and `2.1.0` are valid.

## Protected functions

Protected functions need the trust key of the worker that runs them:

```http
GET /rpc/game/checkSecret?guess=42 HTTP/1.1
x-jitar-trust-key: <trust key>
```

Only give the trust key to trusted backend applications. See [Trust keys](../deploy/security#trust-keys).

## Results

| Return value | Response body | `x-jitar-content-type` |
|:--|:--|:--|
| string | the string | `text/plain` |
| number, boolean | as text, like `42` or `true` | `application/number`, `application/boolean` |
| `null`, `undefined` | empty | `application/null`, `application/undefined` |
| object, array | JSON | `application/json` |

A successful call has status `200`. The `x-jitar-content-type` header tells you how to read the body, because the `content-type` of numbers, booleans and `null` is `text/plain`.

Class instances are sent as JSON of their public fields. Values behind getters, including private `#` fields, are left out. To get the complete value, ask for Jitar's serialized format:

```http
GET /rpc/account/getAccount?id=42 HTTP/1.1
x-jitar-data-encoding: serialized
```

```json
{
    "serialized": true,
    "name": "class",
    "key": "account/Account",
    "args": { "0": "42", "1": "Ada" },
    "fields": { "email": "ada@example.com" }
}
```

`key` is the class's FQN, `args` are the constructor arguments by position and `fields` the other public fields. With this header, arguments must be sent in the same format; a plain object is accepted too. Plain objects in the serialized format look like `{ "serialized": true, "name": "Object", "entries": { ... } }`.

## Errors

A failed call returns the status of the error's class and its message as plain text:

```http
HTTP/1.1 404 Not Found
content-type: text/plain

Account 42 not found
```

| Status | Meaning |
|:--|:--|
| 400 | Invalid arguments, version or request |
| 401 | Not trusted (protected function) or `Unauthorized` thrown |
| 403 | `Forbidden` thrown |
| 404 | Unknown, private or missing version of the function, or `NotFound` thrown |
| 413 | Body larger than `bodyLimit` |
| 500 | Any other error |
| 501 | The service doesn't run functions (a repository) |
| 503 | The service is starting or stopping |

See [Error handling](../develop/error-handling#status-codes) for how functions choose the status.

## Dry runs

`HEAD` and `OPTIONS` requests check a call without running the function:

* the function exists in the requested version;
* the caller may call it (trust key for protected functions);
* the middleware lets it through;
* the arguments match the parameters.

When everything passes, the status is `200` with an empty body; otherwise the status the real call would get. `HEAD` takes its arguments from the query string, `OPTIONS` from the body.

```bash
curl -I "http://localhost:3000/rpc/domain/sayHello?name=World"
```

Browsers use `OPTIONS` as the CORS preflight, see [Cross-origin requests](../develop/security#cross-origin-requests). A dry run stays a dry run through proxies and gateways.

## Redirects

When middleware sets a `Location` header on the response, the status becomes `302`. Use it to redirect browsers, for example after an OAuth login.
