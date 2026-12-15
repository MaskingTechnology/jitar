
# @jitar/init — Architecture

High-level architecture of the init package. For exports, error messages, conventions and commands, see [`AGENTS.md`](./AGENTS.md).

## Purpose

- Creates a new Jitar **project** by copying one of the bundled **templates** (`backend`, `react`, `vue`) to a project folder.
- Checks the names, the template and the project folder first, so a refused request leaves the file system untouched.
- Holds the templates themselves: complete starter applications that are shipped with the `jitar` package.
- Used by the `init` command of `@jitar/cli`.

## Context

```mermaid
flowchart LR
    subgraph Consumers
        CLI["@jitar/cli<br/>InitApp command"]
        JI["jitar<br/>copy script"]
    end

    subgraph INIT["@jitar/init"]
        IM[InitManager]
        TP[("templates/<br/>backend, react, vue")]
    end

    subgraph Dependencies
        NODE["Node.js<br/>node:fs, node:path, node:url"]
    end

    CLI -->|"init()"| IM
    JI -->|"copies to dist/templates"| TP
    IM -->|"reads and copies"| TP
    IM --> NODE
```

- **`InitApp`** — creates an `InitManager` by default (or receives one in its constructor) and passes the `--name`, `--template` and `--location` arguments to `init()`. Messages to the user are printed by the command, not by this package.
- **`jitar`** — uses the package in two ways: the code is bundled through `@jitar/cli`, and its `copy` script copies the `templates/` folder.
- **Node.js only** — the package works directly on the file system and is not reachable from the browser entry point (`packages/jitar/src/client.ts`).
- **No dependencies** — neither `@jitar/*` nor third-party packages; only Node.js built-ins.

### From package to published templates

The code and the templates travel separately and meet again in the `dist` folder of `jitar`.

```mermaid
flowchart LR
    SRC["init/src/<br/>InitManager"] -->|"tsc"| DIST["init/dist/"]
    DIST -->|"Rollup, via @jitar/cli"| JD["jitar/dist/<br/>bundled code"]
    TP[("init/templates/")] -->|"copy script"| JT[("jitar/dist/templates/")]
    JD -.->|"./templates, relative to<br/>import.meta.url"| JT
```

- **Default location**: `InitManager` looks for a `templates` folder next to the running module. That folder only exists in the `jitar` bundle, not in `src/` or `dist/` of this package.
- **Other locations**: code that runs outside the bundle, such as the tests, passes the template location to the constructor.

## Structure

```mermaid
flowchart TB
    subgraph Entry["src/"]
        IDX["index.ts"]
        IM[InitManager]
    end

    subgraph Errors["src/errors/"]
        IN[InvalidName]
        UT[UnknownTemplate]
        PE[ProjectAlreadyExists]
    end

    subgraph Templates["templates/"]
        BE[("backend")]
        RE[("react")]
        VU[("vue")]
    end

    IDX --> IM
    IM -.->|throws| Errors
    IM -->|"reads at runtime"| Templates
```

| Component | Folder | Responsibility |
| --- | --- | --- |
| Entry | `src/index.ts` | Barrel; exports `InitManager` only |
| Manager | `src/InitManager.ts` | Validation, template lookup, project folder check, copying and renaming |
| Errors | `src/errors/` | One class per refused request (internal) |
| Templates | `templates/` | Starter applications; data for this package, not part of its source |

- **Flat package**: one class does all the work; everything else is an error or a template.
- **Templates are outside `src/`**: they are not compiled, and the root ESLint configuration ignores them.
- **No compile-time link**: the code knows no template by name. It discovers them by reading the template folder.

## Template model

```mermaid
classDiagram
    class InitManager {
        -templateRootPath: string
        init(projectName, templateName, rootPath) Promise~void~
    }
    class TemplateRoot {
        <<folder>>
    }
    class Template {
        <<folder>>
        package.json
        jitar.json
        gitignore
        segments/
        services/
        src/
    }
    class Project {
        <<folder>>
        .gitignore
    }

    InitManager --> TemplateRoot : reads
    TemplateRoot *-- Template : one folder per template
    InitManager --> Project : creates
    Project ..> Template : copy of
```

- **A template is a folder**: every directory directly below the template root is a template, and its folder name is the template name. Files in the template root are ignored.
- **Project location**: `<rootPath>/<projectName>`, with `rootPath` resolved against the working directory (default `./`).
- **Project name is a folder name**: it is not written into the project; the `package.json` keeps the name from the template.
- **Current folder**: the project name `.` creates the project in the root location itself.

### Template contents

| Template | Application code | Services |
| --- | --- | --- |
| `backend` | `src/greetings/` in two segments (`hi`, `hello`) | `standalone`, or distributed with `gateway`, `hi` and `hello` |
| `react` | `src/domain/` in one segment, `src/app/` with React and Vite | `standalone` |
| `vue` | `src/domain/` in one segment, `src/app/` with Vue and Vite | `standalone` |

- **Shared shape**: every template has a `jitar.json`, `segments/`, `services/standalone.json`, and `build` and `standalone` scripts. The next steps that `InitApp` prints rely on those scripts.
- **Own dependencies**: each template has its own version ranges for `jitar` and, for the frontend templates, `@jitar/plugin-vite`. Templates are not workspaces of the monorepo.

## Flows

### Create a project (`InitManager.init()`)

```mermaid
flowchart TD
    A["init(projectName, templateName, rootPath)"] --> B{"project name valid<br/>or '.'?"}
    B -- no --> IN[InvalidName]
    B -- yes --> C{template name valid?}
    C -- no --> IN
    C -- yes --> D["read the template names"]
    D --> E{template exists?}
    E -- no --> UT[UnknownTemplate]
    E -- yes --> F{project folder has files?}
    F -- yes --> PE[ProjectAlreadyExists]
    F -- "no, or no folder" --> G["copy the template folder"]
    G --> H["rename files (FILE_RENAMES)"]
```

- **Cheap checks first**: the names are checked before the file system is used.
- **Read-only until the copy**: all checks finish before the first write.
- **Hidden files count**: a folder with only a `.git` folder, for example, is not empty.
- **No roll-back**: when copying or renaming fails, the files copied so far stay in the project folder.

### Run from the command line

```mermaid
sequenceDiagram
    participant EX as jitar/src/cli.ts
    participant IA as InitApp
    participant IM as InitManager
    participant FS as File system

    EX->>IA: execute(args), via Cli
    IA->>IM: init(name, template, location)
    IM->>FS: read templates and project folder
    alt request accepted
        IM->>FS: copy and rename
        IM-->>IA: done
        IA->>IA: print the next steps
    else request refused
        IM-->>IA: throw error
        IA-->>EX: error (unchanged)
        EX->>EX: log, process.exitCode = 1
    end
```

- **Stops after copying**: installing dependencies and building are left to the user; `InitApp` prints the commands.

## Key patterns

### Discovery by folder

- The template names come from the file system on every call, so the lookup and the list in `UnknownTemplate` always match the available folders.
- The requested name is compared with that list. It is only used in a path after it matched.

### Renamed files (`FILE_RENAMES`)

```mermaid
flowchart LR
    T["template<br/>gitignore"] -->|"copy"| P1["project<br/>gitignore"] -->|"rename"| P2["project<br/>.gitignore"]
```

- npm leaves some files, such as `.gitignore`, out of a package. Templates store them under another name, and `init()` renames them in the project.
- The list holds `from` / `to` pairs. Only files in the root of a template are renamed, and a file that the template doesn't have is skipped.

### Error handling

```mermaid
flowchart LR
    OWN["InvalidName<br/>UnknownTemplate<br/>ProjectAlreadyExists"] --> IA["@jitar/cli<br/>InitApp"]
    FS["file system errors"] --> IA
    IA --> EX["jitar/src/cli.ts<br/>logs and sets the exit code"]
```

- **Own errors for refused requests**: one class per reason, each extending `Error` directly, with a message that names the refused value.
- **No wrapping**: file system errors propagate unchanged. A missing template folder gives the original `ENOENT` error, not `UnknownTemplate`.
- **One expected file system error**: `ENOENT` while reading the project folder means that the folder is new; every other error is rethrown.

## Testing approach

```mermaid
flowchart LR
    TP[("templates/")] --> IMF["initManagers.fixture<br/>INIT_MANAGERS"]
    IMF --> IS[InitManager.spec.ts]
    TD["TestDirectory<br/>temporary folder"] --> IS
    TP --> TF["templates.fixture<br/>version ranges"]
    PKG["package.json<br/>version"] --> TF
    TF --> TS[templates.spec.ts]
```

- **Real files**: `InitManager.spec.ts` creates projects from the real templates in a temporary folder, which is removed after each test. The file system is not mocked.
- **Constructor as seam**: the template location is passed to the constructor, so the tests run without building `jitar`, and a missing location can be tested.
- **Templates are tested as data**: `templates.spec.ts` compares the version ranges in the templates with the version of this package, and the plugin range with the `jitar` range.
- **Not covered here**: the tests don't install, build or start a created project.

## Design decisions

- **Templates as plain folders, no templating engine** — files are copied as they are, without variable substitution or file processing. This keeps `init()` a plain copy; the consequence is that nothing in a project, such as the name in `package.json`, is adapted to the user's input.
- **Rename after copying** — the exception to copying as-is, because npm would otherwise leave `.gitignore` out of the published templates.
- **Templates relative to the module** — resolving from `import.meta.url` finds the templates regardless of the working directory. The default depends on the `jitar` build placing them next to the bundle.
- **Template location in the constructor, project location in `init()`** — the template location is fixed for an instance. The project location comes from the command line, after `InitApp` has received its `InitManager`.
- **Never overwrite** — a project folder with files is refused, so existing work can't be lost. The consequence is that a template can't be added to an existing project.
- **Names with only dots are refused** — they point to another folder: `..` as project name would write outside the root location. The project name `.` is allowed on purpose, to create a project in the root location.
- **Available templates in the error** — `UnknownTemplate` lists the valid names, so a typing mistake can be corrected directly.
- **Template versions guarded by a test** — the root `version` script only updates workspaces, so the ranges in the templates are changed by hand. The test fails when a template is behind the major or minor version of this package. Templates may be ahead, because they can depend on features of the next release.
