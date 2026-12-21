---
description: Integrate a React, Vue or other Vite frontend with Jitar, so the browser imports and calls backend functions directly.
---

# Frontend integration

With the Vite plugin, frontend code imports backend functions like any other module. In the browser bundle, the plugin replaces those modules with remote implementations, and adds a Jitar client that sends the calls to the service the page was loaded from.

Works with any Vite-based frontend: React, Vue, Svelte, Solid, or plain TypeScript. The `react` and `vue` templates of `jitar init` are set up this way.

## Setup

```bash
npm install --save-dev @jitar/plugin-vite
```

The client app lives in a folder **inside** the source folder, like `src/app`, and that folder is the Vite root:

```txt
my-app
├─ jitar.json          { "source": "./build", "target": "./dist", ... }
├─ src
│  ├─ domain/          backend functions
│  └─ app/             Vite root
│     ├─ index.html
│     ├─ vite.config.ts
│     └─ components/
```

```ts
// src/app/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import jitar, { type JitarConfig } from '@jitar/plugin-vite';

const jitarConfig: JitarConfig = {
    projectRoot: '../../',               // folder with jitar.json
    sourceRoot: '../',                   // the TypeScript source folder
    jitarUrl: 'http://localhost:3000',   // the Jitar service in development
    segments: [],                        // segments that run in the browser
    middleware: []                       // client middleware modules
};

export default defineConfig({
    root: './src/app',
    build: { outDir: '../../dist/app', emptyOutDir: true },
    plugins: [react(), jitar(jitarConfig)]
});
```

All options are in the [Vite plugin reference](../reference/vite-plugin).

## Build order

The plugin reads the **compiled** application, so compile and build Jitar before Vite:

```json
// package.json
{
    "scripts": {
        "build": "npm run build-domain && npm run build-app",
        "build-domain": "rimraf build dist && tsc -p src/tsconfig.json && jitar build",
        "build-app": "vite build --config src/app/vite.config.ts",
        "dev": "vite --config src/app/vite.config.ts",
        "standalone": "jitar start --service=services/standalone.json"
    }
}
```

The frontend build ends up in `dist/app`. Serve it with a standalone or repository service that has `"assetRoot": "./app"` and lists the files in `assets`.

## Development workflow

Run the Jitar service and the Vite dev server side by side:

```bash
npm run build && npm run standalone
```

```bash
npm run dev
```

The plugin makes the Vite dev server forward `/rpc` requests to `jitarUrl`. Changes to the client app are picked up directly. After changing backend functions, their parameters or segment files:

1. run `npm run build` and restart the Jitar service;
2. restart the Vite dev server (`r` + `enter` in its terminal).

## Running functions in the browser

By default every function in a segment runs in a service. To run a segment in the browser instead, list it in `segments`:

```ts
segments: ['client']
```

Functions in that segment run locally in the browser; calls to other segments go to the service.

## Rules for frontend imports

* **A module can't be partly local and partly remote.** The build fails (`MixedModule`) when only some of a module's functions are in a browser segment.
* **A remote module only contains its functions.** Put constants and classes the client needs in a separate module. Types are always available.
* **Import functions from the module that the segment file lists.** When a segment refers to an `index` module that re-exports a function, import it from that index. Importing the file that contains the code directly includes the code in the browser bundle.
* **Every imported source module must be part of the compiled application,** or be listed in `build.ignore` in `jitar.json` to include its original code (`UnknownSourceModule`). Never ignore modules with backend code.
* **Modules in no segment are bundled as they are.** Don't import backend-only code, like database clients, from the browser.

## Client middleware

Client middleware runs in the browser for every call to a service, for example to add an `Authorization` header:

```ts
// src/app/authenticationMiddleware.ts
import type { Middleware, NextHandler, Request, Response } from 'jitar/client';

class AuthenticationMiddleware implements Middleware
{
    async handle(request: Request, next: NextHandler): Promise<Response>
    {
        const token = sessionStorage.getItem('token');

        if (token !== null)
        {
            request.setHeader('authorization', `Bearer ${token}`);
        }

        return next();
    }
}

export default new AuthenticationMiddleware();
```

```ts
middleware: ['./app/authenticationMiddleware'] // relative to the source root
```

See [Middleware](./middleware).

## Frontend on another domain

The client sends calls to the origin the page was loaded from. When the frontend is served elsewhere, put a [proxy service](../concepts/services#proxy) or your own reverse proxy in front, so both share one origin. Otherwise configure [CORS](./security#cross-origin-requests).
