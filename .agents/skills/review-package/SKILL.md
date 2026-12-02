---
name: review-package
description: Review a whole package under `packages/*` (not a diff) for bugs, security issues, architecture and coding-standard violations, test gaps, documentation drift and improvements, and write the findings to `packages/<package>/REVIEW_RESULTS.md` in a fixed format. Use when asked to review, audit or assess a package.
---

# Review Package

## Overview

A package review looks at **everything** in one package, as it is now. That is the difference with the [`code-review`](../code-review/SKILL.md) skill, which only looks at a change. The result is a work list: a `REVIEW_RESULTS.md` file in the package root that a developer (or an agent) can work through one finding at a time.

The review covers these areas, in order of importance:

| Area | ID prefix | Question |
| --- | --- | --- |
| Bugs | `BUG` | Does the code give wrong results, crash, hang or leak in normal use or edge cases? |
| Security | `SEC` | Can input from outside escape, bypass or abuse something? |
| Architecture | `ARC` | Does the package fit the Jitar architecture: boundaries, dependencies, public API, lifecycle, patterns? |
| Coding standards | `STD` | Does the code follow `CODING_STANDARDS.md` and the `implementation` skill? |
| Tests | `TST` | Is the behavior covered, and do the tests follow the `write-test` skill? |
| Documentation | `DOC` | Are `AGENTS.md`, `README.md` and the code comments accurate? |
| Improvements | `IMP` | What would make the code simpler, faster, more robust or easier to use, without being a bug? |

The conventions themselves are defined in [`CODING_STANDARDS.md`](../../../CODING_STANDARDS.md), the [`implementation`](../implementation/SKILL.md) skill and the [`write-test`](../write-test/SKILL.md) skill. This skill does not repeat them. It says what to look for and how to report it.

When documents disagree:

- A decision written down in the package's `AGENTS.md` (for example "export the whole model") wins over the general checklists in this skill. Don't report it, unless it causes a real problem; then report that problem with **Needs decision**.
- When `CODING_STANDARDS.md`, the skills and a package `AGENTS.md` contradict each other on a rule, report the conflict as a `DOC` finding with **Needs decision** instead of picking a side.

## Ground Rules

- **Read-only, except for the report.** Do not change source, tests or configuration while reviewing. The only file you write is `packages/<package>/REVIEW_RESULTS.md` (and temporary verification specs, which you delete again, see [Verifying findings](#verifying-findings)).
- **Evidence over opinion.** Report a finding only after you checked it in the code. Every finding has a location with line numbers. When you are not sure, mark it `Suspected` and say what would confirm it.
- **Concrete failure scenarios.** For a bug, describe the input or state and the wrong outcome ("calling `run` with `{ '...numbers': [1, 2] }` gives `[[1, 2]]`"), not a vague risk.
- **One problem per finding.** Group only when the same mistake repeats in several places (list all locations in one finding).
- **Root cause and symptoms.** When one design choice causes several separate bugs, write one `ARC` (or `IMP`) finding for the cause and one `BUG` finding per symptom. Each symptom names the root-cause finding in its **Suggested fix**, and uses **Depends on** only when the root cause really must be fixed first. That way each symptom can still be fixed and tested on its own.
- **Deviations that run through the whole package.** When a convention is broken consistently across the package (for example `// Read away the ...` comments in every parse method), report it **once** as a grouped `STD` finding with **Needs decision** and a count of occurrences, with a few example locations. Skip it only when the package `AGENTS.md` documents the deviation as intentional.
- **No noise.** Don't report what ESLint already enforces and passes, personal taste, or theoretical issues without a realistic scenario. A short report with real findings beats a long one.
- **Stay in scope.** Findings are about this package's files. Problems in other packages that you find along the way go to the `Out of scope` section of the report, not into the findings.

## Workflow

### 1. Prepare

1. Read the package's `AGENTS.md`, `package.json` and `README.md` (when present).
2. Read `CODING_STANDARDS.md` and the `implementation` and `write-test` skills, if they are not already in context.
3. If `REVIEW_RESULTS.md` already exists, read it. See [Re-reviewing](#re-reviewing).
4. Record the baseline from the package directory (`packages/<package>`), and keep the output for the report:
   - `npm run build` (this is also the type check of `src/`)
   - `npm run test` (number of tests, passing / failing / skipped)
   - `npm run test-coverage` when the package has tests (statement and branch coverage, and the five least covered files)
   - `npm run lint`

   If a `@jitar/*` dependency is not built, run `npm run build:all` from the repository root first. A failing baseline step is itself a finding (`BUG` for a failing build or test, `STD` for lint).
5. Decide what the package's **main use case** is, from the Purpose in its `AGENTS.md` and from how other packages call it (for example: "`@jitar/build` regenerates every application module with `model.toString()`"). Write it in the report's Baseline paragraph. Severity depends on it (see [Severity](#severity)).

### 2. Map the package

1. List every file in `src/` and `test/`. Read **every** source file in full. Don't sample.
2. Write down for yourself:
   - the public API (`src/index.ts`) and which other packages use each export. Run from the repository root, and quote the glob (zsh fails on an unquoted one):

     ```bash
     grep -rlw '<Name>' packages/*/src --include='*.ts'
     ```

   - the `@jitar/*` and third-party imports, compared with `package.json`;
   - which packages depend on this one (`grep -l '"@jitar/<package>"' packages/*/package.json`), and from those, whether the package is reachable from `packages/jitar/src/client.ts`. Follow the chain upwards: the imports in `client.ts` name the packages it uses, and each of those packages' `package.json` names the next ones. If this package is in that chain, the code that the chain uses must be browser-safe;
   - the components with a lifecycle (`start` / `stop`), state or background work;
   - every place where external input enters (requests, files, environment variables, configuration, CLI arguments, module imports).

### 3. Review each area

Work through the checklists below. Use the [`code-review`](../code-review/SKILL.md) correctness and security checklists as the base list; the items here add what matters when you look at a whole package instead of a diff.

#### Bugs

- [ ] Edge cases of every public method: empty, `undefined`, missing optional configuration, duplicates, zero, negative values, very large input, unicode, Windows paths
- [ ] Async correctness: missing `await`, floating promises, `forEach` with `async`, race conditions between concurrent calls, sequential work that must be parallel or the reverse
- [ ] Error handling: swallowed errors, wrong error class (and so a wrong status code), errors thrown synchronously from a method that returns a promise, `catch` blocks that lose the `cause`
- [ ] State: lifecycle methods that leave a half-started state when a step fails, `start` / `stop` that are not safe to call twice, timers or servers that are never stopped
- [ ] Shared mutable state: default values or fixtures shared between instances, internal collections returned directly, input that is mutated
- [ ] Contracts with other packages: does the package handle what its callers actually send? Read the producing side (for example, the build package generating remote calls) when the format crosses a package boundary
- [ ] Dead or unreachable code paths that hide a mistake (a branch that can never be taken, a field that is written but never read)

#### Security

- [ ] Input validation at every entry point found in step 2
- [ ] Path handling: paths built from input cannot escape their root
- [ ] Trust and access levels are enforced where the package is responsible for them, and the package documents where it relies on another package to do so
- [ ] No secrets in logs, errors or responses; no hard-coded credentials
- [ ] No dynamic code execution, prototype pollution or arbitrary class resolution from untrusted data
- [ ] Denial of service: unbounded recursion, regular expressions with catastrophic backtracking, unbounded collections that grow with input

#### Architecture

- [ ] The package's responsibility matches its purpose in `AGENTS.md`; code that belongs in another package is reported
- [ ] Dependency direction: no dependency on a higher-level package, no cycles (see the `implementation` skill → Dependencies Between Packages)
- [ ] `package.json` declares every imported `@jitar/*` package and third-party dependency, and declares nothing unused. New third-party runtime dependencies are also in `packages/jitar/package.json` and `SERVER_EXTERNALS`
- [ ] Code reachable from `jitar/client` does not use Node.js built-ins
- [ ] Public API: `src/index.ts` exports what other packages need and nothing more; type-only exports use `type`; exports that no package uses are reported as candidates for removal
- [ ] Folder structure (`definitions/`, `errors/`, `interfaces/`, `models/`, `types/`, `utils/`, sub-modules) follows the `implementation` skill and the rest of the package
- [ ] Recurring patterns are used consistently: `*Manager`, `*Builder`, `Local*` / `Remote*`, `can*` dispatch, `Dummy*` placeholders, `configuration` objects, constructor injection
- [ ] Lifecycle components follow the `start` / `stop` pattern with `Starting*Failed` / `Stopping*Failed` errors and `States`
- [ ] Cohesion: classes with too many responsibilities, methods that are too long, duplicated logic between files

#### Coding standards

Check every file against the `implementation` skill checklist and `CODING_STANDARDS.md`. Pay extra attention to what ESLint does not catch:

- [ ] Naming: file name equals default export, class name equals file name, verbs (`get*`, `has*`, `is*`, `can*`, `load*`, `parse*`), error names without `Error` suffix
- [ ] `#private` members, `readonly` fields, single-line getters without a return type, methods with a return type
- [ ] `as const` definitions with a derived type, and raw string values that should use them
- [ ] `unknown` instead of `any`; `as` assertions without a preceding check
- [ ] `undefined` instead of `null`; `??` instead of `||` for defaults
- [ ] Explicit comparisons instead of truthiness and `!`; braces on every block
- [ ] Error classes: right base class, data in `#private` fields with getters, `cause` passed on, message style (present tense, single quotes around values)
- [ ] Import order and `import type`
- [ ] `eslint-disable` comments, leftover `console.*` and commented-out code

#### Tests

Check the test suite against the `write-test` skill:

- [ ] Every public member of every exported component has a spec, with success, edge and error cases. List the members without tests
- [ ] Every error class the package throws is asserted in at least one test
- [ ] Every bug you found has a missing test; mention it in the bug's **Done when**
- [ ] File layout mirrors `src/`, fixtures are in `fixtures/` with an `index.ts`, specs import only from `'./fixtures'`
- [ ] Naming (`describe('<folder>/<Component>')`, `.member(params)`, `should ...`), Arrange / Act / Assert blocks
- [ ] Errors are asserted as exact instances; no weak assertions (`toBeDefined()` where a value is known, `toBeTruthy()` on objects)
- [ ] No `vi.fn()` / `vi.mock()`; test doubles are handwritten classes in fixtures
- [ ] Tests are independent: mutable fixtures are reset, stubbed environment variables are unstubbed, tests don't depend on their order
- [ ] Tests that test the fixture, a library or nothing at all (assertions that can never fail)
- [ ] Tests that assert wrong behavior and so lock a bug in. Mention them in the related bug's **Done when** ("update the assertion at `test/...:<line>`"), not in a separate `TST` finding
- [ ] `TODO` comments in tests, and whether they still apply

#### Documentation

- [ ] `AGENTS.md`: purpose, exports table, "not exported" list, dependencies table, package structure tree and architecture decisions match the code exactly
- [ ] `README.md`, when the package has one (public or private): matches the current purpose, behavior and options
- [ ] Comments that are outdated or explain *what* instead of *why*

Don't ask for `CHANGELOG.md` entries. The root changelog is generated from pull request titles, and package changelogs only point to it.

#### Improvements

Only report an improvement when it has a clear benefit, and say what the benefit is:

- [ ] Simplification: duplicated code, needless abstractions, complex conditions that can be split
- [ ] Performance: repeated work in hot paths (procedure execution, serialization, request handling), lookups that rebuild collections on every call, avoidable `O(n²)`
- [ ] Robustness: clearer error messages with more context, failing early on invalid configuration
- [ ] Usability of the API for other packages: confusing names, asymmetric methods, missing helpers that callers reimplement

### 4. Verify findings

Try to prove every `BUG` and `SEC` finding before you report it. See [Verifying findings](#verifying-findings).

### 5. Write the report

Write `packages/<package>/REVIEW_RESULTS.md` using the [Report Format](#report-format) exactly. Then:

1. Check that the Summary table and the finding headings list the same IDs. From the package directory, this prints nothing when they match:

   ```bash
   diff <(grep -oE '^\| \[[A-Z]+-[0-9]+\]' REVIEW_RESULTS.md | grep -oE '[A-Z]+-[0-9]+' | sort) <(grep -oE '^### [A-Z]+-[0-9]+' REVIEW_RESULTS.md | cut -c5- | sort)
   ```

2. Open each **Location** of the `BUG`, `SEC` and `ARC` findings once more and check that the line numbers point at the code described.
3. Make sure all temporary verification specs are deleted and `git status` shows no changes other than `REVIEW_RESULTS.md`.

Finish by telling the user where the report is, the number of findings per severity, and the most important findings in two or three lines. Also mention every **High** or **Critical** item in the `Out of scope` section, because nobody will see it otherwise.

## Verifying findings

A finding is marked with how sure you are:

| Verification | Meaning |
| --- | --- |
| `Verified` | Reproduced: a throwaway spec or command showed the wrong behavior |
| `Confirmed` | Not executed, but the code path was traced completely and the outcome is certain |
| `Suspected` | Likely, but depends on something you could not check. Say what would confirm it |
| `—` | Not applicable: `STD`, `DOC`, `TST` and `IMP` findings that are plain facts about the code (a missing test, a wrong import order) |

The verification is about the problem **in this package**. When the impact on another package was only traced, keep the verification of the local problem and say in **Evidence** that the cross-package impact is traced, not reproduced.

To reproduce a bug:

1. Write a temporary spec in the package's `test/` folder named `__review__<Topic>.spec.ts`. One file with a `describe` per finding is fine.
2. Write each case as an assertion of the **correct** behavior, so a failing test proves the bug and the failure message shows the actual value. Use `toStrictEqual` / `toBe` with the expected value, not `console.log`. If you do need to log, run with `--disableConsoleIntercept`, or the output is hidden.
3. For code that generates code, also check that the output is valid. For example, write it to a `.mjs` file in a temporary directory outside the repository and run `node --check <file>`. `new Function(code)` does not accept `import` / `export`.
4. Run it with `npx vitest run test/__review__<Topic>.spec.ts` from the package directory.
5. Put the essence of what you observed (input → actual output) in the finding's **Evidence**, then delete the file.

Never leave these files behind, and never change existing tests or source to verify something. A temporary spec may only import from this package and its declared `@jitar/*` dependencies; impact on packages higher up is traced, not run.

## Severity

| Severity | Use for |
| --- | --- |
| **Critical** | Security vulnerability, data loss, a broken build or failing tests, or the main use case failing for most input |
| **High** | Wrong results or crashes in normal use: the main use case fails for common, but not most, input (for example, a common language construct that is regenerated incorrectly) |
| **Medium** | Wrong results in edge cases, silent failures, unhandled rejections, architecture problems that cause real coupling or bugs |
| **Low** | Convention violations, clarity, minor performance, robustness, missing tests for behavior that works |

The severity of a problem found in another package (for the `Out of scope` section) uses the same scale. `TST`, `DOC` and `STD` findings are usually **Low**. A missing test for a `BUG` belongs in that bug's **Done when**, not in a separate `TST` finding.

Add the **Needs decision** flag to a finding when the fix changes public behavior or the public API, or when there are several valid fixes. The maintainer decides before anyone implements it.

## Report Format

The report is in Markdown and always has the sections below, in this order. Keep a section with no findings and write `No findings.` under it, so every report has the same shape. Replace the `<...>` placeholders; keep all other text as is.

````markdown
# Review Results — `@jitar/<package>`

| | |
| --- | --- |
| Date | <YYYY-MM-DD> |
| Branch | `<branch>` |
| Commit | `<short hash>` |
| Reviewer | <agent / model name, or person> |

## How to use this document

- Each finding is self-contained: it has an **ID**, **severity**, **verification**, **location**, **problem**, **evidence**, **suggested fix** and **done when** criteria.
- Pick findings **one at a time**, in the order of the Summary table (most severe first), unless a finding says it depends on another.
- When you finish a finding, tick its checkbox in the finding **and** in the Summary table, and add a one-line note under **Resolution** (for example the commit hash, or "won't fix: reason").
- Follow the package [`AGENTS.md`](./AGENTS.md), the root [`CODING_STANDARDS.md`](../../CODING_STANDARDS.md) and the `implementation` / `write-test` skills.
- After each finding, run `npm run test` and `npm run lint` in this package. Add or update tests for every behavior change.
- Findings marked **Needs decision** change public behavior or API, or have several valid fixes. Confirm the intended behavior with the maintainer before implementing them.

**Severity:** **Critical** = security, data loss, broken build or main use case · **High** = wrong results in normal use · **Medium** = wrong results in edge cases, silent failures or structural problems · **Low** = conventions, clarity, performance, robustness, coverage.

**Verification:** **Verified** = reproduced with a throwaway spec · **Confirmed** = code path fully traced · **Suspected** = likely, see the finding for what would confirm it · **—** = not applicable.

## Baseline

| Check | Result |
| --- | --- |
| Build and type check (`npm run build`) | <✅ passes / ❌ fails> |
| Lint (`npm run lint`) | <✅ clean / ❌ n problems> |
| Tests (`npm run test`) | <n passing, n failing, n skipped> |
| Coverage (`npm run test-coverage`) | <statements %, branches %, or "not available"> |
| Least covered files | <up to five files with their statement %, or "—"> |

**Main use case:** <what callers use this package for, and which package calls it.>

<One or two sentences on the overall state of the package: its strongest and weakest areas.>

## Summary

| ID | Area | Severity | Verification | Title | Decision | Status |
| --- | --- | --- | --- | --- | --- | --- |
| [BUG-01](#bug-01) | Bugs | High | Verified | <title> | | [ ] |
| [SEC-01](#sec-01) | Security | Medium | Confirmed | <title> | Needs decision | [ ] |
| ... | | | | | | |

**Totals:** <n> Critical · <n> High · <n> Medium · <n> Low

## Bugs

### BUG-01
- [ ] **<Title>** — Severity: **<severity>** · <verification>[ · **Needs decision**]

**Location:** `src/<path>.ts:<line>[-<line>]`[, more locations]

**Problem:** <What is wrong and why. For a bug, the concrete input or state and the wrong outcome.>

**Evidence:** <What you observed or traced: test output, the code path, the caller that triggers it.>

**Suggested fix:** <How to fix it, with a short code example when it helps. For "Needs decision", list the options.>

**Depends on:** <IDs of findings to do first, or "—".>

**Done when:**
- <Verifiable criteria, including the test that must be added or changed.>

**Resolution:**

---

## Security

<Findings SEC-01, SEC-02, ... in the same format, or "No findings.">

## Architecture

<Findings ARC-01, ... in the same format, or "No findings.">

## Coding Standards

<Findings STD-01, ... in the same format, or "No findings.">

## Tests

<Findings TST-01, ... in the same format, or "No findings.">

## Documentation

<Findings DOC-01, ... in the same format, or "No findings.">

## Improvements

<Findings IMP-01, ... in the same format, or "No findings.">

## Out of scope

<Problems found in other packages or in shared configuration while reviewing this package, so they can be reviewed there, most severe first. One bullet each: "**<severity>** — `packages/<package>/src/<file>.ts:<line>` — <one-line description>". Or "None.">

## Not reviewed

<What was not checked and why (for example, "Coverage not available: package has no tests", "Windows path behavior not verified on Windows"), or "Nothing.">
````

### Format rules

- IDs are `<PREFIX>-<two digits>`, numbered per area in order of severity (most severe first), and never reused. The heading of a finding is only its ID (`### BUG-01`), so the Summary links stay stable when titles change.
- The Summary table is sorted by severity first, then by area in the order of the table in the [Overview](#overview), then by ID.
- **Location** only lists files of this package, relative to the package root (`src/...`, `test/...`). Code in other packages that triggers or suffers from the problem is mentioned in **Evidence**, with the full path from the repository root (`packages/build/src/...`).
- Optional fields: **Evidence** may be left out for `STD`, `DOC` and simple `IMP` findings; **Depends on** may be left out when there is no dependency. All other fields are required.
- Separate findings with `---`. Don't add sections, and don't rename or reorder them.

## Re-reviewing

When `REVIEW_RESULTS.md` already exists:

1. For each existing finding, check whether it is fixed in the code.
   - Fixed and ticked: keep it, with its ID and **Resolution**.
   - Fixed but not ticked: tick it and write `Resolution: fixed (found during re-review on <date>)`.
   - Not fixed: keep it, and update the location and line numbers.
   - No longer applicable (code removed or rewritten): tick it and write `Resolution: obsolete — <reason>`.
2. Add new findings with the next free number in their area. Never renumber existing findings.
3. Update the header table, the Baseline and the Summary table.

The report then shows both the history and the current state, so open work is never lost.
