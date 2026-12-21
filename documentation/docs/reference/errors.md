---
description: Lookup table of Jitar error messages from the CLI, configuration, build and runtime, with their causes and fixes.
---

# Errors

Look up a message to find its cause. `<…>` marks a variable part. Errors are often wrapped: the log shows the outer error first and the causes after `=>`.

## CLI

| Message | Cause and fix |
|:--|:--|
| `Command '<name>' not found` | Unknown command. Run `jitar help` |
| `Unknown option '<option>' for command '<command>'` | Typo or unsupported option. Run `jitar help <command>` |
| `Missing value for option '<option>'` | An option without a value |
| `Missing argument '<option>'` | A required option, like `--service`, is missing |
| `Invalid log level '<level>'` | Use `debug`, `info`, `warn`, `error` or `fatal` |
| `Unknown template '<template>'` | Use `react`, `vue` or `backend` |
| `Project folder '<folder>' already exists and is not empty` | Choose another `--name` or `--location` |

## Configuration

| Message | Cause and fix |
|:--|:--|
| `Configuration file '<file>' not found` | Wrong path for `--config` or `--service` |
| `Configuration file '<file>' does not contain valid JSON` | Fix the JSON. An unquoted `${VAR}` with a non-numeric value also breaks it |
| `Environment variable for '${<name>}' in '<file>' is not set` | Set the variable, or pass `--env-file` |
| `Environment file '<file>' not found` | Wrong path for `--env-file` |
| `Invalid runtime configuration '<file>'` | `jitar.json` has an unknown property or a wrong type; see the lines after `=>` |
| `Invalid service configuration '<file>'` | The service file has an unknown property or a wrong type. Note it's `middleware`, not `middlewares` |
| `No service configured` | The service file has no service type |
| `A service configuration can only have one service type` | Remove all but one of `standalone`, `worker`, `gateway`, `repository`, `proxy` |

## Build

| Message | Cause and fix |
|:--|:--|
| `Build failed` | Wraps every build error; see the causes |
| `Failed reading module from '<file>'` | A compiled module can't be parsed |
| `Segmented module not found '<file>'` | A segment lists a module that isn't in the compiled source. Compile first, check the path |
| `Module '<file>' does not export '<key>'` | A segment lists an export that doesn't exist |
| `The export '<key>' from file '<file>' is not a function or a class.` | A segment lists a variable, like an arrow function. Use a function declaration |
| `Function '<name>' from file '<file>' is not async` | Add `async` |
| `Implementation '<key>' of module '<file>' has an invalid access level '<access>'` | Use `private`, `protected` or `public` |
| `Implementation '<key>' of module '<file>' has an invalid version '<version>'` | Use `major[.minor[.patch]]` |
| `Procedure '<fqn>' has a duplicate implementation with version '<version>'` | Two functions with the same FQN and version. Rename one with `as`, or give them different versions |
| `Procedure '<fqn>' has different implementations in segment '<a>' and segment '<b>'` | A function in several segments must have the same versions, access and names in all |
| `Implementation '<key>' of module '<file>' has a different name, version or access in segment '<a>' and segment '<b>'` | Same as above, for one export |
| `Module '<file>' has a circular export of '<key>'` | Re-exports that point at each other |
| `Module '<file>' uses a namespace of segmented module '<other>', which is not supported` | `import * as x` of a segmented module. Use named imports |

## Runtime

| Status | Message | Cause and fix |
|:--:|:--|:--|
| 400 | `Unknown parameter '<name>'` | The call has an argument the function doesn't have. Check names; prefix middleware arguments with `*` |
| 400 | `Missing value for parameter '<name>'` | A required argument is missing |
| 400 | `Invalid value for parameter '<name>'` | A rest parameter that isn't an array |
| 400 | `Invalid version number '<version>'` | Malformed `x-jitar-procedure-version` header |
| 400 | `Missing procedure name` / `Invalid procedure name '<fqn>'` | Empty FQN, or one containing `..` |
| 400 | `Invalid path '<path>'` | A malformed file path |
| 401 | `Request not trusted` | Calling a protected function without the worker's trust key |
| 401 | `Invalid trust key` | A worker registering at a gateway with another trust key |
| 403 | `Procedure '<fqn>' (v<version>) is not accessible` | Calling a private function from another segment. Make it protected or public |
| 404 | `Procedure '<fqn>' not found` | Unknown, private or not loaded function, or no matching version |
| 404 | `Unknown worker id '<id>'` | A worker report for a worker the gateway removed. The worker registers again |
| 500 | `No worker available for procedure '<fqn>'` | All workers for the function are unavailable. Check their health |
| 500 | `ClassNotResolvable` | Sending an instance of a class, or a custom error, that isn't registered in the segment |
| 501 | `Not implemented` | A function call to a repository, or a file request to a worker or gateway |
| 503 | `Server is not started` | The service is starting or stopping |
| | `Invalid middleware in '<file>'` | The module's default export has no `handle` method. Export an instance |
| | `Invalid health check in '<file>'` | The module's default export has no `name` or `isHealthy`. Export an instance |
| | `Another runtime is already registered in this process` | Two Jitar runtimes (services or clients) in one process |
