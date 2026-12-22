# Workflow for development

This document describes the workflow we use for the development of Jitar. For the contribution
guidelines, see [CONTRIBUTING.md](./CONTRIBUTING.md). For the structure of the code, see
[ARCHITECTURE.md](./ARCHITECTURE.md).

## Environment

To work on Jitar, you need the following tools:

- Node.js 22.18 or higher
- npm 11 or higher
- Code editor (Visual Studio Code recommended)

Note: Jitar is managed as a monorepo with Turbo. You don't need specific knowledge about Turbo to work on Jitar.

## Installation

1. Clone the repository, or your fork of it if you're an external contributor.
1. Run `npm ci` to install all dependencies of the packages.

The [documentation](./documentation/README.md), [website](./website/README.md) and
[examples](./examples/README.md) aren't part of the monorepo workspaces. They have their own
dependencies and instructions.

### Git hooks

The repository includes a git hook that runs `npm ci` when `package-lock.json` differs after switching branches.
To enable it, run the following command from the project root:

```bash
git config --local core.hooksPath .githooks/
```

## Development

Run the following commands from the project root:

- `npm run build` to build all packages.
- `npm run test` to run all tests.
- `npm run lint` to lint all packages.
- `npm run review` to run all tests and linting.

To work on a single package, run `npm run build`, `npm run test` or `npm run lint` in the package folder.
This doesn't build the packages it depends on, so build all packages from the project root first.

## Creating a pull request

1. Create a new issue, or pick an existing one.
1. Create a branch from `main` named after the issue number and subject, for example `123-short-description`.
1. Make your changes, following the [coding standards](./CODING_STANDARDS.md).
1. Update the [documentation](./documentation/README.md) if necessary.
1. Run `npm run build` to build all packages.
1. Run `npm run review` to run all tests and linting.
1. Commit using [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), and push the changes.
1. Create a pull request to `main`.
1. [CodeRabbit](https://www.coderabbit.ai/) will review your pull request automatically.

Note: The tests and linting only run automatically for pull requests that change files in `packages`.

## Publishing

Releases are done by the maintainers. To do consistent releases, we use the following steps:

1. Create a new issue and branch.
1. Update the version number of all packages, for example `npm run version 1.2.3`.
1. Update the version of the `jitar` and `@jitar/*` dependencies in `examples/*/package.json` and
   `packages/init/templates/*/package.json`. The previous step doesn't do this.
1. Update the [website](./website/README.md) current version for the new release.
1. Update the [documentation](./documentation/README.md#keeping-things-in-sync) for the new release.
1. Run `npm run changelog` to update the [changelog](./CHANGELOG.md).
1. Run `npm run build` and `npm run review`. The publish workflow doesn't run the tests and linting.
1. Commit and push the changes.
1. Create a pull request.
1. Once the pull request is merged, tag the release on `main`, for example `v1.2.3`.
1. Manually run the [Publish packages](https://github.com/MaskingTechnology/jitar/actions/workflows/publish.yml)
   workflow on GitHub to publish the packages to npm.
