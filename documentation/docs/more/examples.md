---
description: Example projects that each demonstrate one Jitar feature, and a full-stack reference application.
---

# Examples

## Feature examples

Each example in the repository's [examples folder](https://github.com/MaskingTechnology/jitar/tree/main/examples) shows one feature, with a standalone setup and, where it applies, a distributed setup. Every example has a `requests.http` file with calls to try.

| Example | Shows |
|:--|:--|
| [hello-world](https://github.com/MaskingTechnology/jitar/tree/main/examples/hello-world) | The smallest possible application |
| [segmentation](https://github.com/MaskingTechnology/jitar/tree/main/examples/segmentation) | Splitting an application over a gateway and two workers |
| [load-balancing](https://github.com/MaskingTechnology/jitar/tree/main/examples/load-balancing) | One segment on two workers |
| [access-protection](https://github.com/MaskingTechnology/jitar/tree/main/examples/access-protection) | Private, protected and public functions, with trust keys |
| [multi-version](https://github.com/MaskingTechnology/jitar/tree/main/examples/multi-version) | Several versions of a function |
| [data-transportation](https://github.com/MaskingTechnology/jitar/tree/main/examples/data-transportation) | Class instances passed between segments |
| [error-handling](https://github.com/MaskingTechnology/jitar/tree/main/examples/error-handling) | Custom errors across segments |
| [health-checks](https://github.com/MaskingTechnology/jitar/tree/main/examples/health-checks) | A custom health check |
| [middleware](https://github.com/MaskingTechnology/jitar/tree/main/examples/middleware) | Logging, redirecting and adding arguments in middleware |
| [resources](https://github.com/MaskingTechnology/jitar/tree/main/examples/resources) | A shared resource with set up and tear down scripts |

To run one:

```bash
cd examples/hello-world
npm install
npm run build
npm run standalone
```

## Templates

`jitar init` creates a starting point with a working setup:

* `react` and `vue`: a full-stack application with a Vite frontend.
* `backend`: functions only, with a single-process setup and a gateway with two workers.

See the [CLI reference](../reference/cli#init).

## Full-stack application

[Comify](https://github.com/MaskingTechnology/comify) is an open source social media application, built with Jitar, that shares comics. It shows how the parts come together in a real application:

* authentication with client and service middleware;
* validation in the application;
* immutable data and compensating actions (sagas);
* custom errors;
* standalone and distributed deployments;
* a frontend and domain separated with the Vite plugin;
* external services with set up, tear down and health checks.
