# @jitar/init

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the init package.

## Purpose

This package provides the `InitManager` class for creating new Jitar applications from templates. It is consumed by the CLI package (`@jitar/cli`) via the `init` command.

## Exports

A single class is exported from `src/index.ts`:

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `InitManager`   | class | Core class that validates names, verifies template existence, and copies template files to a project directory. |

## Dependencies

This package has no dependencies. It only uses Node built-ins (`node:fs`, `node:path`, `node:url`).

## Package structure

```
src/
├── InitManager.ts        ← Main class; validates names, verifies templates, copies template files
├── index.ts              ← Re-exports InitManager
└── errors/
    ├── InvalidName.ts    ← Thrown when a project or template name fails validation
    ├── ProjectAlreadyExists.ts ← Thrown when the project folder exists and is not empty
    └── UnknownTemplate.ts ← Thrown when the requested template does not exist
templates/                ← Bundled project templates (backend, react, vue)
```

## Architecture

### Overview

#### InitManager

The `InitManager` class has one private field:

| Field | Type | Description |
|-------|------|-------------|
| `#templateRootPath` | `string` | Path to the directory that contains the templates. |

**`constructor(templateRootPath?: string)`**: Takes the directory that contains the templates. Defaults to the `templates/` directory next to the running module.

**`init(projectName: string, templateName: string, rootPath = './'): Promise<void>`**: The single public method. Validates both names, verifies the template exists as a directory and the project folder has no files, then copies the template folder to `<rootPath>/<projectName>` (`rootPath` resolved against the working directory).

#### Error Classes

| Error Class | Constructor | Message |
|-------------|-------------|---------|
| `InvalidName` | `(name: string, type: string)` | `Invalid ${type} name '${name}'` |
| `ProjectAlreadyExists` | `(location: string)` | `Project folder '${location}' already exists and is not empty` |
| `UnknownTemplate` | `(templateName: string, availableNames: string[])` | `Unknown template '${templateName}', available templates: ${availableNames.join(', ')}` |

All extend `Error` directly. They follow the standard error class pattern: PascalCase class name, `export default class`, constructor calling `super(message)` with a message built from the constructor arguments.

### Decisions

- **Template resolution**: By default, templates are resolved relative to the module's location at runtime using `import.meta.url`. This ensures templates are found regardless of the working directory. The default only works in the `jitar` bundle, because the `jitar` package copies the templates next to it. Elsewhere, such as in the tests, pass the template location to the constructor.
- **Name validation**: Both project and template names are validated against `/^(?!\.+$)[a-zA-Z0-9.\-_]+$/` before any file operations. Names with only dots are refused, because they point to another folder. The project name `.` is the exception: it creates the project in the root location itself. Invalid names throw `InvalidName`.
- **Template verification**: The template name must equal the name of a directory in `templates/`. If not, `UnknownTemplate` is thrown, which lists the available templates. A missing `templates/` directory gives the original file system error, so it doesn't look like a typing mistake.
- **Existing projects**: `init` never overwrites files. If the project folder exists and is not empty (hidden files count), `ProjectAlreadyExists` is thrown before anything is copied. A new or empty folder is accepted.
- **Copy behavior**: Uses `fsp.cp()` with `{ recursive: true }` to copy the template directory.
- **Renamed files**: npm leaves some files, such as `.gitignore`, out of a package. Templates therefore store them under another name (`gitignore`), and `init` renames them after copying. The names are listed in `FILE_RENAMES` in `InitManager.ts`. Only files in the root of a template are renamed, and files that a template doesn't have are skipped.
- **Template versions**: The root `version` script doesn't update the templates, so change `jitar` and `@jitar/plugin-vite` in every template by hand when the major or minor version changes. `test/templates.spec.ts` fails when a template is behind the version of this package, or when the two ranges differ. Templates may be ahead, because they can depend on features of the next release.
- **No templating engine**: Apart from the renamed files, templates are copied as-is. No variable substitution or file processing is performed.

## Coding Conventions

- Allman brace style, with `allowSingleLine: true` for simple single-line cases.
- Open curly braces always go on the next line.
- Use single quotes for strings. Use backticks with template expressions for concatenation.
- One trailing blank line at EOF.
- Private fields use JavaScript `#` syntax.
- No comments explaining the *what*; comments may explain the *why*.

## Templates

Three templates are bundled under `templates/`:

| Template | Description |
|----------|-------------|
| `backend` | A backend-only Jitar project with services and segments. |
| `react` | A Jitar project with a React frontend (Vite + React). |
| `vue` | A Jitar project with a Vue frontend (Vite + Vue). |

Templates are validated by checking if the requested template name corresponds to an existing directory under `templates/`. The name validation regex is `/^(?!\.+$)[a-zA-Z0-9.\-_]+$/`. The `jitar` package copies these templates into its `dist/templates` during its build.

## Consumed By

The CLI package imports and uses `InitManager`. It receives one instance in the constructor of its `InitApp` command, which is why the location is an argument of `init` instead of the constructor:

```typescript
import { InitManager } from '@jitar/init';

const initManager = new InitManager();
await initManager.init(projectName, templateName, rootPath);
```

The CLI `InitApp` command passes three CLI arguments:
- `--name` (required): The project name used for creating the project folder.
- `--template` (required): The template to use (`react`, `vue`, or `backend`).
- `--location` (optional): The root location for the project (defaults to `'./'`).

## Configuration

- Extends root `tsconfig.json` with `rootDir: ./src` and `outDir: ./dist`.
- Package is `private: true` — it is not published independently.
- TypeScript target: `esnext`, module: `esnext`, moduleResolution: `bundler`.
- Uses ES modules (`"type": "module"`).

## Commands

| Command | Script | Description |
|---------|--------|-------------|
| `npm run test` | `vitest run` | Run the tests |
| `npm run test-coverage` | `vitest run --coverage` | Run the tests with a coverage report |
| `npm run build` | `tsc -p tsconfig.json` | Compile to `./dist` |
| `npm run lint` | `eslint` | Lint source files |
| `npm run clean` | `shx rm -rf dist` | Remove build artifacts |

The tests create projects from the real templates in a temporary directory, which is removed after each test.

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
