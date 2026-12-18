---
description: Definitions of the terms used in the Jitar documentation.
---

# Glossary

## Access level
Who may call a function from outside its segment: `private` (nobody), `protected` (trusted callers) or `public` (anyone). Set per function in a segment file. See [Segments](../concepts/segments#access-levels).

## Asset
A file of the application served by a repository or standalone service, like the HTML, scripts and images of a frontend. Only files that match the `assets` patterns are served.

## Build
`jitar build`: turns the compiled application and the segment files into a bundle per segment in the target folder.

## Dry run
A `HEAD` or `OPTIONS` call that passes every check and the middleware, but doesn't run the function.

## FQN (fully qualified name)
The unique name of a function: the folder of its module relative to the source folder, plus the function name, like `domain/account/getAccount`. See [Names](../concepts/functions#names-fqn).

## Gateway
A service that routes function calls to workers, with load balancing and failover.

## Health check
A module that reports whether a service can do its work. Unhealthy workers get no calls.

## Middleware
A module that intercepts incoming function calls, to read or change requests and responses.

## Procedure
A function that is listed in a segment, and can therefore be called remotely. Can have several versions (implementations).

## Project configuration
`jitar.json`: where the compiled source, the build output, the segment files and the resource files are.

## Proxy
A service that forwards function calls to a gateway and other requests to a repository, so browsers see one origin.

## Remote implementation
A generated function with the same name and parameters as a function in another segment, that sends a request instead of running the code.

## Repository
A service that serves the application's files (assets), like its frontend.

## Resource
A module whose single instance is shared by all segments in a process, like a database pool. See [Resources](../concepts/resources).

## RPC API
The HTTP endpoints at `/rpc/{fqn}` through which every public function can be called.

## Segment
A named group of modules that are deployed together. Defined in `segments/<name>.json`.

## Service
A running Jitar process with one role: standalone, worker, gateway, repository or proxy. Defined in a service configuration file.

## Service configuration
A JSON file that tells `jitar start` which service to run and how.

## Shared module
A module that is in no segment. It is available to all segments and the frontend, and never called remotely.

## Standalone
A service that runs segments and serves assets in one process.

## Trust key
A shared secret between the services of an application. Protects protected functions (on workers) and worker registration (on gateways).

## Worker
A service that runs one or more segments, on its own or registered at a gateway.
