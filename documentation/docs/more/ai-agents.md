---
description: How AI coding agents can use this documentation, and a ready-to-use AGENTS.md section with the rules for writing Jitar applications.
---

# AI coding agents

This documentation is written to work for coding agents as well as people: every page starts with a summary, reference pages use tables, and error messages are quoted exactly so they can be searched.

## Machine-readable index

[`/llms.txt`](/llms.txt) lists every page with a one-line description, following the [llms.txt](https://llmstxt.org) convention. Point your agent at it, or at the pages it needs:

| Task | Pages |
|:--|:--|
| Understand Jitar | [How it works](../introduction/how-it-works), [Glossary](../reference/glossary) |
| Write functions | [Functions](../concepts/functions), [Data transport](../concepts/data-transport) |
| Edit configuration | [Segment](../reference/segment-configuration), [service](../reference/service-configuration) and [project](../reference/project-configuration) configuration |
| Fix an error | [Errors](../reference/errors) |
| Integrate a frontend | [Frontend integration](../develop/frontend), [Vite plugin](../reference/vite-plugin) |

## AGENTS.md for Jitar projects

Copy this section into the `AGENTS.md` (or `CLAUDE.md`, or your agent's instruction file) of a project that uses Jitar. Adjust the paths to your project.

````md
## Jitar

This project uses Jitar (https://docs.jitar.dev), a distributed runtime. Functions are called
across processes by configuration; there is no hand-written API layer.

### Layout
- `src/` source, compiled by `tsc` to `build/` (the Jitar `source`); `jitar build` writes to `dist/`.
- `segments/*.json` which modules belong to which segment, with access levels.
- `services/*.json` how each process runs (`standalone` for development).
- `jitar.json` project configuration.

### Writing functions that are in a segment
- Export them, make them `async`, and declare them with `function` (no arrow functions).
- One function per file, named after the function.
- No module-level mutable state; use a database or a resource module (`resources/*.json`).
- Arguments and results are copied between processes: return what you change, don't mutate inputs.
- Parameter names are the API: renaming a parameter of a public function is a breaking change.
- Validate argument values in public functions; Jitar only checks argument names.
- Throw errors that extend Jitar's error classes (`NotFound`, `BadRequest`, ...) to set the status;
  register custom error and data classes in the segments that send and receive them (`{ "default": {} }`).
- Never put secrets in error messages or in modules that are in no segment.

### Segments
- New functions are `private` by default. Use `public` only for functions the browser or external
  clients call, and `protected` for functions only other segments call.
- The FQN of a function is `<folder of the module relative to src>/<function name>`, used in `/rpc/<fqn>`.

### Commands
- Build: `npm run build` (tsc, then `jitar build`, then the frontend). Clean `build/` and `dist/` first.
- Run: `npm run standalone`, then call `GET http://localhost:3000/rpc/<fqn>?<arg>=<value>`.
- After changing functions or segment files: rebuild and restart the Jitar service and the Vite dev server.
````

## Things agents commonly get wrong

| Mistake | Correct |
|:--|:--|
| Writing `fetch('/api/...')` calls or Express routes for own functions | Import and call the function; list it in a segment |
| `export const fn = async () => {}` in a segment | `export async function fn() {}` |
| `"middlewares": [...]` in a service file | `"middleware": [...]` |
| Expecting `jitar build` to compile TypeScript | Run `tsc` first; `source` in `jitar.json` points to its output |
| Expecting a mutated argument to change at the caller | Return the new value |
| Making every function `public` | Default to `private`; `public` is reachable by anyone |
| Assuming `protected` is safe without a trust key | Configure `trustKey` on standalone services, workers and the gateway |
| Using the file name in the FQN | The FQN is the folder plus the function name |
