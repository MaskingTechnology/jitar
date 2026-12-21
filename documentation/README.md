# Jitar | Documentation

The user documentation of Jitar, published at [https://docs.jitar.dev](https://docs.jitar.dev). It is built with [VitePress](https://vitepress.dev).

## Running the documentation

```bash
npm install
npm run docs:dev
```

Build the static site with `npm run docs:build`. The build fails on dead internal links.

## Structure

The home page (`docs/index.md`) is a start page for the documentation, not a product page: it says what the docs cover, which version they describe, and where to start for each goal. Introducing and promoting Jitar is left to the website ([jitar.dev](https://jitar.dev)). Keep it short, in the normal doc layout.

The other pages live in `docs`, grouped by what the reader wants to do:

| Folder | Kind of page | Contents |
|:--|:--|:--|
| `introduction` | Tutorial | What Jitar is, quick start, how it works, adding Jitar to a project |
| `concepts` | Explanation | Functions, segments, services, data transport, resources |
| `develop` | How-to | Building applications: frontend, middleware, security, errors, … |
| `deploy` | How-to | Running applications: topologies, load balancing, security, monitoring |
| `integrate` | How-to | Calling Jitar from other applications |
| `reference` | Reference | Complete, table-based facts: CLI, configuration files, HTTP API, JavaScript API, errors, glossary |
| `more` | Other | Examples, AI agents, upgrading, migrating away, community, about |

The sidebar is defined in `docs/.vitepress/config.ts`.

## Writing guidelines

* **One topic per page.** Each page starts with a `description` in its front matter and a short introduction that says what the page covers.
* **Facts come from the code.** Check behavior, defaults and messages in the packages before documenting them. Quote error messages exactly, so readers and agents can search for them.
* **Facts live in one place.** Reference pages hold the complete facts (options, defaults, messages); other pages explain and link to them.
* **Use the terms from the [glossary](docs/reference/glossary.md)** consistently.
* **Name HTTP only where it is inherent** (the RPC API, HTTP options, browser traffic). Elsewhere, use protocol-neutral words like "call" and "endpoint".
* **Application security concerns** (things Jitar leaves to the application) are documented in `docs/develop/security.md`.

## Keeping things in sync

* **New or renamed page:** update the sidebar in `docs/.vitepress/config.ts` and the index in `docs/public/llms.txt`. When it is a starting point for a goal, also add it to the "Where to start" table of the home page and the matching list in `llms.txt`; the two must stay the same.
* **Moved or removed page:** add a redirect from the old URL to `docker/nginx.conf`, and update links in the repository (`README.md`, package READMEs, `website/`).
* **New release:** update the documented version in `docs/index.md`, `docs/introduction/what-is-jitar.md` and `docs/public/llms.txt`, and add the migration guide to `docs/more/upgrading.md`.

## Deployment

`docker/build.sh` builds the site and an nginx image that serves it, including the redirects in `docker/nginx.conf`. Run it from this folder.
