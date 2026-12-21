
# Jitar

**A distributed runtime for full-stack JavaScript and TypeScript applications.**

Build your application as a (modular) monolith. Decide by configuration where each part runs (browser, server, or several servers) and change that decision later without rewriting code.

[Website](https://jitar.dev) · [Documentation](https://docs.jitar.dev) · [Examples](examples/README.md) · [Discord](https://discord.gg/Bqwy8azp5R) · [Introduction video](https://www.youtube.com/watch?v=BMgJ4wZbCWg)

> [!NOTE]
> Jitar is pre-1.0. The API and configuration format may still change between minor versions. See the [roadmap](ROADMAP.md) for what's left before 1.0, and the [changelog](CHANGELOG.md) for what changed.

## Why Jitar?

In most full-stack projects, the line between client and server is built into the code: HTTP endpoints, API clients, DTOs and routing all have to be written and kept in sync. Moving a function from one side to the other, or splitting a backend into services, means refactoring.

Jitar takes that line out of your code and puts it in configuration:

- You write plain `async` functions and import them as usual.
- You group modules into **segments** and choose which functions each segment exposes.
- Jitar builds a bundle per segment and replaces imports of functions that aren't local with remote calls, so callers never need to know where a function runs.
- You pick a deployment topology (one process, or a gateway with several workers) with **service** configuration files.

## How it works

**1. Write a function.**

```ts
// src/domain/sayHello.ts
export async function sayHello(name: string): Promise<string>
{
    return `Hello, ${name}!`;
}
```

**2. Call it like any other function**, from the browser or from another function.

```ts
import { sayHello } from './domain/sayHello';

const message = await sayHello('World');
```

**3. Put it in a segment** to decide where it runs and who can call it.

`segments/default.json`

```json
{
    "./domain/sayHello": { "sayHello": { "access": "public" } }
}
```

**4. Choose how to run it.** One process for development:

`services/standalone.json`

```json
{
    "http": { "host": "127.0.0.1", "port": 3000 },
    "standalone": { "segments": ["default"] }
}
```

Or a gateway in front of several workers in production, each running its own segments, with no change to the application code:

`services/gateway.json`

```json
{
    "http": { "host": "127.0.0.1", "port": 3000 },
    "gateway": {}
}
```

`services/worker.json`

```json
{
    "http": { "host": "127.0.0.1", "port": 3001 },
    "worker": { "gateway": "http://127.0.0.1:3000", "segments": ["default"] }
}
```

These examples leave trust keys out. In production, set a `trustKey` on the gateway and its workers, so only trusted workers can register and protected functions are guarded, and keep the gateway and workers off untrusted networks: each service listens on all interfaces, whatever `host` it advertises.

See [Services](https://docs.jitar.dev/concepts/services.html) for every service type (standalone, gateway, worker, repository and proxy) and the setups they form, [Topologies](https://docs.jitar.dev/deploy/topologies.html) for deploying them, and the [service configuration reference](https://docs.jitar.dev/reference/service-configuration.html) for all options.

## Getting started

Jitar requires **Node.js 22 or higher**.

### New project

```bash
npm install -g jitar
jitar init --name=my-app --template=react
cd my-app
npm install
npm run build
npm run standalone
```

The application is now available at <http://localhost:3000>. The available templates are `react`, `vue` and `backend`.

### Existing project

```bash
npm install jitar
```

Then follow the guide [Add Jitar to an existing project](https://docs.jitar.dev/introduction/existing-project.html). For Vite-based frontends, see [Frontend integration](https://docs.jitar.dev/develop/frontend.html).

### Learn more

- [Quick start tutorial](https://docs.jitar.dev/introduction/quick-start.html)
- [How it works](https://docs.jitar.dev/introduction/how-it-works.html): functions, segments, services and the path of a remote call
- Video series: [Create](https://www.youtube.com/watch?v=PLfcR7nb9ac), [scale](https://www.youtube.com/watch?v=iM7XYSDIfFI) and [secure](https://www.youtube.com/watch?v=m6vxhw0S7LA) a full-stack app
- [Example applications](examples/README.md), one concept each: segmentation, load balancing, access protection, multi-versioning, error handling, health checks, middleware and more
- [AI coding agents](https://docs.jitar.dev/more/ai-agents.html): rules for agents working on Jitar projects, and [`llms.txt`](https://docs.jitar.dev/llms.txt)

## Features

**For development**

- **No API layer to write.** Jitar generates the client-server communication.
- **End-to-end type safety.** Remote calls use your own TypeScript signatures, so refactoring tools and the compiler work across the network boundary.
- **Framework agnostic.** Works with React, Vue and other frontend frameworks, or with no frontend at all.
- **Rich data transport.** Class instances, dates, maps, sets, errors, typed arrays and other values are serialized and restored on the other side.
- **Versioned functions.** Several versions of a function can run side by side.

**For operations**

- **Routing.** Calls are routed to the worker that runs the function.
- **Load balancing.** Calls are spread across workers that run the same segment.
- **Health checks.** Worker health is monitored, and you can add your own checks (database, queue, etc.).
- **Access control.** Each [function](https://docs.jitar.dev/concepts/segments.html#access-levels) is `private` (the default: callable only within its own segment), `protected` (callable only by clients holding the trust key, which requires a `trustKey` in the worker or standalone configuration; without one, protected functions are not guarded) or `public` (callable by anyone). Files are served only when they are listed explicitly.

## Security model

Jitar secures what it exposes itself: its endpoints, access levels, trust between workers, file serving, and what internal details reach clients in errors and logs.

Your application stays responsible for authentication, authorization, CSRF protection, rate limiting, and trusting `x-forwarded-*` headers. These are implemented with middleware. See [Security](https://docs.jitar.dev/develop/security.html) for details.

## Extending Jitar

Jitar supports two kinds of plugins:

- **Middleware** adds logic to every incoming request (authentication, logging, CORS, etc.). Calls a service makes internally, to functions it runs itself, skip its middleware.
- **Health checks** add health information (database connections, external services, etc.).

Ready-made plugins for common concerns are in the [jitar-plugins repository](https://github.com/MaskingTechnology/jitar-plugins). See [Middleware](https://docs.jitar.dev/develop/middleware.html) and [Health checks](https://docs.jitar.dev/develop/health-checks.html) for writing your own.

## Further reading

The *Anatomy of a Distributed JavaScript Runtime* series explains the design:

1. [Motivation and goals](https://javascript.plainenglish.io/the-anatomy-of-a-distributed-javascript-runtime-part-i-4d550f1f5bbe)
1. [Splitting applications](https://javascript.plainenglish.io/the-anatomy-of-a-distributed-javascript-runtime-part-ii-321762404778)
1. [Running applications](https://javascript.plainenglish.io/the-anatomy-of-a-distributed-javascript-runtime-part-iii-3400d66c15cc)
1. [Distributing applications](https://javascript.plainenglish.io/the-anatomy-of-a-distributed-javascript-runtime-part-iv-distributing-applications-7e9e9b7df54f)
1. [Consolidation and conclusions](https://javascript.plainenglish.io/the-anatomy-of-a-distributed-javascript-runtime-part-v-consolidation-and-conclusions-e84b04148f54)

Use cases:

- [How I Speed Up Full-stack Development by Not Building APIs](https://medium.com/better-programming/how-i-speed-up-full-stack-development-by-not-building-apis-7f768335bec6)
- [How I Split a Monolith Into Microservices Without Refactoring](https://medium.com/better-programming/how-i-split-a-monolith-into-microservices-without-refactoring-5d76924c34c2)

For the internals of this repository, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Contributing

Contributions are welcome. Please read the [contributing guidelines](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md) first, and see [all contributors](https://github.com/MaskingTechnology/jitar/graphs/contributors).

## License

Jitar is released under the [MIT License](LICENCE).
