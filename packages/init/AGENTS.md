# @jitar/init

Extends the root [`AGENTS.md`](../../AGENTS.md). Creates new Jitar projects by copying a bundled template (`backend`, `react` or `vue`) to a project folder. Private package, used by the `init` command of `@jitar/cli`; only `InitManager` is exported, the error classes stay internal.

Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing `InitManager`, the templates or how they are located: it holds the context, template model, flows, key patterns and design decisions.

## Constraints

- **No dependencies**: only Node.js built-ins (`node:fs`, `node:path`, `node:url`).
- **Template location**: defaults to `templates/` next to the running module (`import.meta.url`), so it doesn't depend on the working directory. The default only works in the `jitar` bundle, because the `jitar` build copies the templates next to it. Elsewhere, such as in the tests, pass the location to the constructor.
- **Project location**: an argument of `init()`, not of the constructor, because the CLI `InitApp` command receives its `InitManager` before it knows the location.
- **Check before writing**: `init()` does all its checks before it copies anything.
- **Names**: project and template names must match `NAME_REGEX`. Names with only dots are refused, because they point to another folder. The exception is the project name `.`, which creates the project in the root location itself.
- **Templates are discovered**: every directory in `templates/` is a template; the code has no list of names. The description of `--template` in the CLI `InitApp` command does list them, so update it when adding or removing a template.
- **Never overwrite**: a project folder that is not empty (hidden files count) is refused; a new or empty folder is accepted.
- **No templating engine**: templates are copied as-is, without variable substitution or file processing. The only exception is renaming files.
- **Renamed files**: npm leaves some files, such as `.gitignore`, out of a package. Store them in the template under another name (`gitignore`) and list them in `FILE_RENAMES`. This only works for files in the root of a template; files that a template doesn't have are skipped.
- **Template versions**: the root `version` script doesn't update the templates. Change `jitar` and `@jitar/plugin-vite` in every template by hand when the major or minor version changes, and keep both ranges equal. Templates may be ahead of this package, because they can depend on features of the next release, but not behind; `test/templates.spec.ts` checks this.

## Errors

| Error | Thrown when | Message |
| --- | --- | --- |
| `InvalidName` | a project or template name is not valid | `Invalid ${type} name '${name}'` |
| `UnknownTemplate` | no template has the given name | `Unknown template '${templateName}', available templates: ${availableNames.join(', ')}` |
| `ProjectAlreadyExists` | the project folder is not empty | `Project folder '${location}' already exists and is not empty` |

All extend `Error` directly. File system errors are not wrapped: a missing `templates/` directory gives the original error, so it doesn't look like a typing mistake in the template name.

## Testing

- Commands: `npm run test`, `npm run test-coverage`, `npm run lint`, `npm run build` (to `./dist`), `npm run clean`.
- The tests create projects from the real templates in a temporary directory (`TestDirectory`), which is removed after each test.
