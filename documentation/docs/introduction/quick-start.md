---
description: Create a Jitar project from a template, run it, and learn the four steps from function to deployment.
---

# Quick start

In this guide you create a full-stack project, run it, and learn the four steps every Jitar application follows: write a function, call it, group it in a segment, and choose how to run it.

## 1. Create a project

```bash
npx jitar init --name=my-app --template=react
```

Templates: `react`, `vue` (both with a Vite frontend) and `backend` (no frontend). Then install, build and start:

```bash
cd my-app
npm install
npm run build
npm run standalone
```

Open [http://localhost:3000](http://localhost:3000). The page shows a message that was produced by a function in a service.

::: tip GLOBAL INSTALL
You can also install the CLI globally with `npm install -g jitar` and run `jitar init ...`. Inside a project, the scripts use the local `jitar` dependency.
:::

## 2. Write a function

Functions are the building blocks of a Jitar application. The template has one:

```ts
// src/domain/sayHello.ts
export async function sayHello(name: string): Promise<string>
{
    return `Hello, ${name}!`;
}
```

It is a plain exported `async` function. The `async` is required: the caller doesn't know where the function runs, and a remote call always returns a promise.

## 3. Call it from anywhere

The frontend imports and calls the function like any other:

```tsx
// src/app/components/App.tsx
import { sayHello } from '../../domain/sayHello';

const message = await sayHello('World');
```

There is no fetch call and no endpoint in your code. When the function is not part of the frontend, Jitar replaces the import with a remote implementation that calls the service. Types, autocomplete and refactoring keep working across that boundary.

## 4. Group it in a segment

A segment is a deployable piece of the application. It lists the functions it contains and who may call them:

```json
// segments/default.json
{
    "./domain/sayHello": { "sayHello": { "access": "public" } }
}
```

The file name is the segment name (`default`). The key is the module, relative to the source folder; inside it are the exports to include. `public` means the function can be called from outside the segment, including the browser. Functions are `private` by default.

*Try it:* remove the entry, run `npm run build` again and restart. The frontend now runs `sayHello` itself instead of calling the service.

## 5. Choose how to run it

A service configuration decides what a Jitar process does. The template has one for running everything in a single process:

```json
// services/standalone.json
{
    "http": { "host": "127.0.0.1", "port": 3000 },
    "standalone":
    {
        "segments": ["default"],
        "fallback": "index.html",
        "assetRoot": "./app",
        "assets": ["index.html", "vite.svg", "assets/**/*"]
    }
}
```

The standalone service runs the `default` segment and serves the frontend files. Files are only served when they match the `assets` patterns.

In production you can run the same code as a gateway with several workers, each running its own segments. Only the service configurations change: see [Services](../concepts/services) and [Deployment topologies](../deploy/topologies).

## The project

```txt
my-app
├─ jitar.json            project configuration: where sources, segments and output are
├─ segments/default.json what belongs together
├─ services/standalone.json how to run it
├─ src
│  ├─ domain/            functions (compiled by tsc into ./build)
│  └─ app/               the Vite frontend
└─ package.json
```

The `build` script compiles the TypeScript to `./build`, runs `jitar build` to create the segment bundles in `./dist`, and builds the frontend with Vite. The `standalone` script runs `jitar start --service=services/standalone.json`.

::: info FRONTEND DEVELOPMENT
For fast frontend iteration, run `npm run dev` next to `npm run standalone`. The Vite dev server forwards function calls to Jitar. After changing functions or segment files, run `npm run build` and restart both. See [Frontend integration](../develop/frontend).
:::

## Next steps

* [How it works](./how-it-works): what `jitar build` and `jitar start` do.
* [Functions](../concepts/functions) and [Segments](../concepts/segments): the rules and options.
* [Project structure](../develop/project-structure): how to organize a growing application.
