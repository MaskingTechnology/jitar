---
name: write-architecture
description: Write or update the high-level architecture document (`packages/<package>/ARCHITECTURE.md`) of a package under `packages/*`, in a fixed format with mermaid diagrams for context, structure, model, pipelines and patterns. Use when asked to write, create, update or refresh the architecture document of a package.
---

# Write Architecture

## Overview

An architecture document explains **how a package is built and why**, at a level above the code: who uses it, how it is structured, which model it works on, how data flows through it, which patterns it relies on and which decisions shaped it. It is written for developers and agents that are about to change the package.

It is the companion of the package's `AGENTS.md`:

| Document | Holds |
| --- | --- |
| `AGENTS.md` | Rules and instructions: exports, dependencies, conventions, commands, constraints, testing rules |
| `ARCHITECTURE.md` | Explanation and visualization: context, structure, model, pipelines, patterns, design decisions |

Don't copy the rules of `AGENTS.md` into the architecture document; link to it instead. Overlap is fine where a rule is needed to explain a design (for example "never throws" in a purpose bullet).

The reference document is [`packages/build/ARCHITECTURE.md`](../../../packages/build/ARCHITECTURE.md). Other good examples: `analysis`, `configuration`, `execution`, `logging`, `runtime`, `scheduling`, `serialization`, `services`, `sourcing` and `validation`.

## Ground Rules

- **Describe what is, not what should be.** Every statement must be true for the current code. Check it in the source before writing it. Don't document planned work, wishes or review findings.
- **Established patterns only.** Document what the code does consistently. A one-off is not a pattern; an inconsistency is not a design decision.
- **No references to work lists.** Don't mention `REVIEW_RESULTS.md`, finding IDs (`ARC-03`), issue numbers or branches. They go stale; the architecture document must not.
- **Concise.** Bullet points and short summaries. One idea per bullet. Lead with a **bold** term, then explain. No paragraphs of prose, no marketing language.
- **Names from the code.** Use the exact class, method, folder and error names, in backticks in text. Diagrams use the same names.
- **High level.** Explain responsibilities, relations and flows. Don't list every method, every file or every error; pick what a reader needs to understand the design.
- **Ask, don't guess.** See [When to ask](#when-to-ask).
- **Only write the document.** Don't change source, tests or configuration. The only other file you may change is the package `AGENTS.md`, to add the link to the architecture document (see [Workflow](#workflow), step 6).

## When to ask

Stop and ask the user (with the `AskUserQuestion` tool when available) before writing a section when:

- a pattern, dependency or library is unfamiliar and its role can't be derived from the code;
- the reason behind a structure or decision is not clear from the code, the `AGENTS.md`, the comments or the git history;
- the code is inconsistent and it is unclear which variant is the intended pattern;
- the code and the `AGENTS.md` (or an existing `ARCHITECTURE.md`) disagree;
- a component looks unused, duplicated or misplaced.

Group the questions and ask them together, after mapping the package and before writing. Each question names the files involved and what you found. Don't invent a rationale to fill the **Design decisions** section.

## Workflow

### 1. Prepare

1. Read the root `AGENTS.md`, `CODING_STANDARDS.md` and the package's `AGENTS.md`, `package.json` and `README.md` (when present).
2. Read the reference document [`packages/build/ARCHITECTURE.md`](../../../packages/build/ARCHITECTURE.md), if it is not already in context.
3. If the package already has an `ARCHITECTURE.md`, read it. See [Updating](#updating).

### 2. Map the package

1. Inspect the folder structure of `src/` and `test/`, and the configuration (`package.json`, `tsconfig.json`, `vitest.config.ts`).
2. Read the source code. For small packages read every file; for large packages read every entry point, model and orchestrating class in full, and sample the repeated parts (for example one of twelve serializers).
3. Write down for yourself:
   - **the public API**: `src/index.ts` (and other entry points in `package.json` `exports`);
   - **the consumers**: which packages use this one, and which exports they use. Run from the repository root (quote the globs, zsh fails on unquoted ones):

     ```bash
     grep -l '"@jitar/<package>"' packages/*/package.json
     grep -rlw '<Export>' packages/*/src --include='*.ts'
     ```

   - **the dependencies**: `@jitar/*` and third-party imports, and what each is used for;
   - **runtime constraints**: whether the package is reachable from `packages/jitar/src/client.ts` (and therefore runs in the browser), or Node.js only;
   - **the layers or components**: folders, their responsibility, and the direction of the dependencies between them;
   - **the model**: the main data structures and their relations;
   - **the flows**: the main use cases from entry point to result, lifecycles and state machines;
   - **the patterns**: recurring solutions (builders, facades, strategies, chains, readers/generators, error wrapping, ...);
   - **the decisions**: choices with a visible trade-off, and their reason (from code comments, `AGENTS.md` or git history).
4. Ask the open questions (see [When to ask](#when-to-ask)).

### 3. Write the document

Write `packages/<package>/ARCHITECTURE.md` in the [format](#document-format) below.

### 4. Check the diagrams

For every mermaid block, check it against the [diagram rules](#diagram-rules). Every node name must exist in the code (or be a clearly named concept, like `(files)` or `Consumers`).

### 5. Verify the content

Go through the document statement by statement and check each one against the code: names, folders, method names, error names, defaults, ordering, which package calls what. Fix or remove anything you can't confirm.

### 6. Link from `AGENTS.md`

Make sure the package `AGENTS.md` points to the document, right below its title, for example:

```markdown
This file extends the root [`AGENTS.md`](../../AGENTS.md) with package-specific information. Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing <the parts where the architecture matters>: it holds the <main sections>.
```

Only add or adjust this sentence; don't change the rest of the `AGENTS.md`.

### 7. Report

Tell the user the document was written (or updated), list the sections, and list the assumptions you made and the questions that are still open.

## Document Format

The sections below are fixed, in this order. Sections marked *optional* are left out when they don't apply; the others are always present. Use the heading names as given; the allowed alternatives are listed per section.

````markdown

# @jitar/<package> — Architecture

High-level architecture of the <package> package. For <what AGENTS.md holds, e.g. conventions and commands>, see [`AGENTS.md`](./AGENTS.md).

## Purpose

## Context

## Layered structure

## Domain model

## Pipelines

## Key patterns

## Testing approach

## Design decisions
````

### Title and intro

- The file starts with an empty first line (repository convention, like the reference), followed by the title.
- Title: `# @jitar/<package> — Architecture` (with an em dash). For the umbrella package: `# jitar — Architecture`.
- One sentence below the title, linking to `AGENTS.md` and saying what the reader finds there.

### Purpose

- 2–4 bullets: what the package does, what it produces or returns, and where it is used.
- Bold the key concepts (**target** code, **validation scheme**, ...).

### Context

- A `flowchart LR` with three groups: `Consumers` (packages and classes that use this one), the package itself (its public entry points), and `Dependencies` (`@jitar/*` packages and notable third-party libraries, with the parts used).
- Label nodes as `"@jitar/<name><br/>ClassName"`. Label edges when the relation is not a plain call (`creates`, `injects`, `start() / stop()`, `bundled into`).
- Below the diagram, one bullet per entry point or consumer role, and bullets for runtime constraints (browser-safe, Node.js only) and notable absence of dependencies.
- Optional table when consumers use the package differently (for example `Consumer | Uses | On failure`).

### Layered structure

Alternative heading: `## Structure`, for small or flat packages without layers.

- A `flowchart TB` with one `subgraph` per layer (or group of components), named after its folder: `subgraph Source["source/ — read & model"]`. Show the dependencies between the main components and, dotted (`-.->`), the use of shared folders.
- A table:
  - layered: `| Layer | Folder | Responsibility |`;
  - flat: `| Component | Folder | Responsibility |`.
  Include a row for errors (`src/errors/`, co-located `*/errors/`) and for shared `definitions/`, `types/` and `utils/` when present.
- Bullets for the structural rules: dependency direction, what the barrel files (`index.ts`) expose, what stays internal, mirrored folders, how tests mirror `src/`.

### Domain model

Alternative heading: `## <Concept> model` when the core concept has a better name (`Configuration model`, `Runtime model`, `Service model`, `Scheme model`, `Core model`).

- A `classDiagram` of the main model: aggregates, their parts and relations (`*--` composition, `o--` aggregation, `<|--` inheritance, `-->` association). Show the fields and methods that explain the model, not all of them.
- Add a second `###` sub-section with its own diagram when the package has a separate model (for example `### Messages`).
- Bullets for the rules of the model: identity, invariants, defaults, naming (FQNs, IDs), easily confused concepts.

### Pipelines

Alternative headings: `## Flows` (for request/response style packages) or `## Lifecycles` (when the package is mainly about state machines).

- One `###` sub-section per main flow, named after the use case with the entry point in backticks: `### Full build (\`BuildManager\`)`.
- Diagram type per flow:
  - `sequenceDiagram` for interactions between components over time;
  - `flowchart TD` for decisions and branching;
  - `stateDiagram-v2` for lifecycles and state machines.
- Bullets for what the diagram doesn't show: ordering requirements, parallelism, preconditions, failure behaviour.

### Key patterns

- One `###` sub-section per established pattern, named after the pattern, with the class in backticks when it lives in one place: `### Re-export tracing (\`MemberLocator\`)`.
- A diagram when it helps; a pattern that is a coding convention (for example `#private` fields with getters, `as const` definitions) can be bullets only.
- Always include `### Error handling`: which errors exist, where they are thrown, how they are wrapped (`{ cause }`) and where they surface. Add a `flowchart LR` of the wrapping chain when there is one.
- Optional: a sub-section for package-wide coding conventions (`### Coding patterns` or `### Conventions in code`) when they explain the design.

### Testing approach (optional)

- Include only when the package's test set-up is architecturally relevant: test doubles that replace a seam (in-memory file systems, writers, fake timers), factories instead of shared fixtures, or what is tested directly versus through the public API.
- A `flowchart LR` of the test building blocks, and bullets.
- Don't repeat the general rules of the `write-test` skill.

### Design decisions

- Bullets in the form `- **Decision** — reason and consequence.` (bold term, em dash, explanation).
- Only decisions with a visible trade-off or alternative. Each must have a reason from the code, comments, `AGENTS.md`, git history or the user. If the reason is unknown, ask.
- A decision may have nested bullets or a diagram when the reasoning spans several packages.

## Diagram Rules

- **Every diagram earns its place.** It shows structure, relations or flow that bullets can't. Don't draw a diagram with one or two nodes.
- **Short aliases, readable labels**: `BM[BuildManager]`, `AR --> MR`. Use `<br/>` for a second line (a package name, a folder, a short note).
- **Quote labels** that contain special characters (`/`, `(`, `)`, `:`, `@`, `.`, `'`): `CLI["@jitar/cli<br/>BuildApp command"]`.
- **Escape** `<` and `>` in flowchart labels as `&lt;` and `&gt;`; in `classDiagram` use `~` for generics (`Map~string, ScheduledTask~`).
- **Shapes with meaning**: `[(name)]` for data stores and files, `[[name]]` for types and interfaces, `{question?}` for decisions.
- **Edges**: solid for calls and dependencies, dotted (`-.->`) for "uses", "throws", "returns" or type-only relations. Label edges when the relation is not obvious.
- **Direction**: `LR` for context and pipelines of steps, `TB` for layers, `TD` for decision trees.
- **Consistent names**: the same component has the same alias and label in every diagram of the document.
- **One concern per diagram**: split a diagram rather than crossing many edges.

## Writing Style

- Bullets and tables over prose. Keep a bullet to one or two lines.
- Lead with a **bold** term: `- **One-way dependency**: \`target\` depends on \`source\` models; ...`. Use a colon after the term in structural bullets and an em dash (` — `) in purpose, context and decision bullets, as in the reference.
- Code identifiers, file names, folders and values in backticks.
- Present tense, active voice. Plain English; no filler ("basically", "simply", "it should be noted").
- Link to other documents with relative paths (`[\`AGENTS.md\`](./AGENTS.md)`).
- Aim for 200–400 lines. A small package ends up near the lower end; don't pad it.
- End the file with a single newline.

## Updating

When `ARCHITECTURE.md` already exists:

1. Keep the existing section order and headings; bring them in line with the [format](#document-format) when they differ (rename or move sections, don't drop content that is still true).
2. Re-map the package (step 2 of the workflow) and compare it with the document:
   - **Changed**: update the text and the diagrams (renamed classes, moved folders, new steps in a flow).
   - **Added**: add new consumers, components, flows and patterns in the right section.
   - **Removed**: remove what no longer exists. Don't leave "previously ..." notes.
   - **Unclear**: when the document states a decision the code no longer follows, ask whether the decision changed before rewriting it.
3. Verify the whole document again (step 5), not only the parts you changed.
4. Report what changed per section.
