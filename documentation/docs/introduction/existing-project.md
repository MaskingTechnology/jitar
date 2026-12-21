---
description: Step-by-step guide to adding Jitar to an existing Node.js backend, with or without a frontend.
---

# Add Jitar to an existing project

This guide adds Jitar to an existing Node.js project, with or without a frontend. You replace your API layer with segment configuration, step by step.

## Before you start

Check the [requirements](./what-is-jitar#status-and-requirements): Node.js 22+, ESM, and a build step that outputs JavaScript. Read [How it works](./how-it-works) first if you haven't.

## 1. Install Jitar

```bash
npm install jitar
npm install --save-dev typescript rimraf
```

## 2. Compile to a separate folder

Jitar reads compiled JavaScript. Configure TypeScript to emit ES modules to a folder of its own, for example `build`:

```json
// tsconfig.json
{
    "compilerOptions": {
        "target": "esnext",
        "module": "esnext",
        "moduleResolution": "bundler",
        "outDir": "build",
        "rootDir": "src"
    }
}
```

And make sure `package.json` contains `"type": "module"`.

## 3. Add the project configuration

Create `jitar.json` in the project root:

```json
{
    "source": "./build",
    "target": "./dist",
    "segments": "./segments"
}
```

`source` is the compiled code, `target` is where `jitar build` writes the bundles. The build overwrites files in the target folder, so never point it to your sources. See [Project configuration](../reference/project-configuration).

## 4. Turn endpoints into functions

For every API endpoint, find the function that does the work, or extract one when the logic lives in the route handler:

```ts
// Before: an Express route
app.get('/api/accounts/:id', async (req, res) =>
{
    const account = await db.accounts.find(req.params.id);
    res.json(account);
});
```

```ts
// After: a plain function
// src/domain/account/getAccount.ts
export async function getAccount(id: string): Promise<Account>
{
    return db.accounts.find(id);
}
```

Follow the [function rules](../concepts/functions#rules): exported, `async`, declared with `function`, no module-level state.

## 5. Create a segment

List the functions in a segment file. For a monolithic backend, one segment is enough to start:

```json
// segments/backend.json
{
    "./domain/account/getAccount": { "getAccount": { "access": "public" } },
    "./domain/account/createAccount": { "createAccount": { "access": "public" } }
}
```

If your backend already consists of services, create a segment per service. See [Segments](../concepts/segments).

## 6. Add a service configuration and scripts

```json
// services/standalone.json
{
    "http": { "port": 3000 },
    "standalone": { "segments": ["backend"] }
}
```

```json
// package.json
{
    "scripts": {
        "build": "rimraf build dist && tsc && jitar build",
        "standalone": "jitar start --service=services/standalone.json"
    }
}
```

Run `npm run build && npm run standalone`. Every public function is now available at `/rpc/<path>/<function>`, for example `GET /rpc/domain/account/getAccount?id=42`.

## 7. Replace the API calls

* **Frontend:** add the [Vite plugin](../develop/frontend) and import the functions directly instead of calling your API.
* **Other consumers:** call the [RPC API](../integrate/rpc-api) or use the [JavaScript client](../integrate/javascript-client).

Then remove the routes, controllers and API clients that are no longer used.

## 8. Move cross-cutting logic

Authentication, logging and similar logic that lived in your web framework's middleware moves to [Jitar middleware](../develop/middleware). Database connections and other start-up work move to [set up and tear down scripts](../develop/setup-and-teardown).

## 9. Choose how to deploy

Start with the standalone service. Split into a gateway and workers only when you need to scale or isolate part of the application. See [Deployment topologies](../deploy/topologies).
