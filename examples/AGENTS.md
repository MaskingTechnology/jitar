
# Examples

This file extends the root [`AGENTS.md`](../AGENTS.md) with instructions for the `examples/` folder.

## Purpose

Each example is a **lesson**: it shows one concept of Jitar with the least code that makes the concept visible when you run it. The documentation (`documentation/docs`) is the reference: it holds the details, options, edge cases and variations. An example links to the documentation for those, and stays small.

## Adding an example

Add an example only when both are true:

- the concept is understood best by running it (a feature, a deployment setup, an interaction between services);
- no existing example shows it, and extending one would give that example a second lesson.

Rules, mappings and option lists belong in the documentation, also when they are new.

## Extending an example

Before adding a procedure, request or setup to an example, check it against the lesson in the example's README title and intro. An addition that teaches something else, or a variation of the same thing, goes to the documentation instead. Look at the whole example after the change: when explaining it takes more than one short "How it works" section, it carries more than one lesson.

## Format

Follow [`hello-world`](./hello-world) (standalone only) and [`segmentation`](./segmentation) (gateway and workers):

- the README sections: intro, *How it works*, *Project setup*, *Running the example*;
- a `requests.http` with one commented request per behaviour, including the failing ones with their status code;
- a standalone service, plus a gateway and workers only when the lesson needs more than one process.

The `jitar` dependency in every example's `package.json` matches the version of `packages/jitar`. Raise it in all examples together.

## Keeping the examples in sync

A change to Jitar that affects what an example uses (configuration, headers, the RPC API, an exported class or function, CLI options) also updates that example, in the same change. Search `examples/` for the changed name.

When an example is added, renamed or removed, also update:

- the list in [`README.md`](./README.md);
- the table in `documentation/docs/more/examples.md`;
- links to it from the documentation (search `documentation/docs` for `examples/<name>`).

## Verifying

Run every changed example against the local build, in the setup its README describes (standalone and, when it has one, the gateway with its workers), and send each request in `requests.http`:

1. `npm run build` from the repository root.
2. In the example: `npm install --no-save ../../packages/jitar`, so it uses the local build instead of the published version.
3. `npm run build`, start the services in the order of the README, and check each response against the comment above its request.
