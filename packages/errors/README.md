
# Jitar Errors

The generic errors of the [Jitar](https://jitar.dev) runtime.

This is an internal package. It isn't published on its own, but is bundled into the [`jitar`](../jitar/README.md) package, which exports all errors to applications.

## Purpose

- Provides the base error classes, inspired by the HTTP status codes.
- Every error extends the native `Error` and has a default message.
- The other packages extend these errors for their own errors, so every error that reaches a caller maps to the right status code.

## Errors

| Error | Status code | Default message |
| --- | --- | --- |
| `BadRequest` | 400 | Invalid request |
| `Unauthorized` | 401 | Unauthorized |
| `PaymentRequired` | 402 | Payment required |
| `Forbidden` | 403 | Forbidden |
| `NotFound` | 404 | Not found |
| `Teapot` | 418 | I'm a teapot |
| `ServerError` | 500 | Server error |
| `NotImplemented` | 501 | Not implemented |
| `ServiceUnavailable` | 503 | Service unavailable |

Any other error maps to status code 500. The mapping itself lives in `@jitar/execution`.

## Architecture

This package has no architecture document of its own, because it only contains the error classes. See the [global architecture](../../ARCHITECTURE.md) for how the errors are used across the runtime.

## Development

```bash
npm run build
npm run lint
```

The package has no tests. Run these in the package folder, or in the repository root for all packages. See [DEVELOPMENT.md](../../DEVELOPMENT.md) for setting up the repository.

## More information

* [Website](https://jitar.dev)
* [Documentation](https://docs.jitar.dev)
