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
| Documentation | `DOC` | Are `AGENTS.md`, `README.md` and `CHANGELOG.md` accurate? |
| Improvements | `IMP` | What would make the code simpler, faster, more robust or easier to use, without being a bug? |

The conventions themselves are defined in [`CODING_STANDARDS.md`](../../../CODING_STANDARDS.md), the [`implementation`](../implementation/SKILL.md) skill and the [`write-test`](../write-test/SKILL.md) skill. This skill does not repeat them. It says what to look for and how to report it. When those documents disagree with each other or with the code base as a whole, report the conflict as a `DOC` finding instead of picking a side.

## Ground Rules

- **Read-only, except for the report.** Do not change source, tests or configuration while reviewing. The only file you write is `packages/<package>/REVIEW_RESULTS.md` (and temporary verification specs, which you delete again, see [Verifying findings](#verifying-findings)).
- **Evidence over opinion.** Report a finding only after you checked it in the code. Every finding has a location with line numbers. When you are not sure, mark it `Suspected` and say what would confirm it.
- **Concrete failure scenarios.** For a bug, describe the input or state and the wrong outcome ("calling `run` with `{ '...numbers': [1, 2] }` gives `[[1, 2]]`"), not a vague risk.
- **One problem per finding.** Group only when the same mistake repeats in several places (list all locations in one finding).
- **No noise.** Don't report what ESLint already enforces and passes, personal taste, or theoretical issues without a realistic scenario. A short report with real findings beats a long one.
- **Stay in scope.** Problems in other packages that you find along the way go to the [Out of scope](#out-of-scope) section, not into the findings.

## Workflow

### 1. Prepare

1. Read the package's `AGENTS.md`, `package.json`, `README.md` (when present) and `CHANGELOG.md` (when present).
2. Read `CODING_STANDARDS.md` and the `implementation` and `write-test` skills, if they are not already in context.
3. If `REVIEW_RESULTS.md` already exists, read it. See [Re-reviewing](#re-reviewing).
4. Record the baseline from the package directory (`packages/<package>`), and keep the output for the report:
   - `npm run build`
   - `npm run test` (number of tests, passing / failing)
   - `npm run test-coverage` when the package has tests (statement and branch coverage, and the least covered files)
   - `npm run lint`
   - `npx tsc --noEmit -p tsconfig.json`

   If a `@jitar/*` dependency is not built, run `npm run build:all` from the repository root first. A failing baseline step is itself a finding (`BUG` for a failing build or test, `STD` for lint).

### 2. Map the package

1. List every file in `src/` and `test/`. Read **every** source file in full. Don't sample.
2. Write down for yourself:
   - the public API (`src/index.ts`) and which other packages use each export (`grep -rn "<Name>" packages/*/src --include=*.ts`);
   - the `@jitar/*` and third-party imports, compared with `package.json`;
   - whether the package is reachable from `packages/jitar/src/client.ts` (then it must be browser-safe);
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
- [ ] `TODO` comments in tests, and whether they still apply

#### Documentation

- [ ] `AGENTS.md`: purpose, exports table, "not exported" list, dependencies table, package structure tree and architecture decisions match the code exactly
- [ ] `README.md` (public packages `jitar` and `@jitar/plugin-*`): matches the current behavior and options
- [ ] `CHANGELOG.md`: user-visible fixes found in this review will need an entry (mention it in the finding's **Done when**)
- [ ] Comments that are outdated or explain *what* instead of *why*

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

1. Check that every ID in the Summary table links to a finding, and every finding is in the Summary table.
2. Check that every location exists and the line numbers are right.
3. Make sure all temporary verification specs are deleted and `git status` shows no changes other than `REVIEW_RESULTS.md`.

Finish by telling the user where the report is, the number of findings per severity, and the most important findings in two or three lines.

## Verifying findings

A finding is marked with how sure you are:

| Verification | Meaning |
| --- | --- |
| `Verified` | Reproduced: a throwaway spec or command showed the wrong behavior |
| `Confirmed` | Not executed, but the code path was traced completely and the outcome is certain |
| `Suspected` | Likely, but depends on something you could not check. Say what would confirm it |

To reproduce a bug, write a temporary spec in the package's `test/` folder named `__review__<Topic>.spec.ts`, run it with `npx vitest run test/__review__<Topic>.spec.ts`, and delete it afterwards. Put the essence of what you observed in the finding's **Evidence**. Never leave these files behind, and never change existing tests or source to verify something.

## Severity

| Severity | Use for |
| --- | --- |
| **Critical** | Security vulnerability, data loss, a broken build or failing tests, or a crash in the main use case |
| **High** | Wrong results or crashes in normal use |
| **Medium** | Wrong results in edge cases, silent failures, unhandled rejections, architecture problems that cause real coupling or bugs |
| **Low** | Convention violations, clarity, minor performance, robustness, missing tests for behavior that works |

`TST`, `DOC` and `STD` findings are usually **Low**. A missing test for a `BUG` belongs in that bug's **Done when**, not in a separate `TST` finding.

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

**Verification:** **Verified** = reproduced with a throwaway spec · **Confirmed** = code path fully traced · **Suspected** = likely, see the finding for what would confirm it.

## Baseline

| Check | Result |
| --- | --- |
| Build (`npm run build`) | <✅ passes / ❌ fails> |
| Type check (`tsc --noEmit`) | <✅ clean / ❌ n errors> |
| Lint (`npm run lint`) | <✅ clean / ❌ n problems> |
| Tests (`npm run test`) | <n passing, n failing, n skipped> |
| Coverage (`npm run test-coverage`) | <statements %, branches %, or "not available"> |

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

<Problems found in other packages or in shared configuration while reviewing this package, one bullet each with location and a one-line description, so they can be reviewed there. Or "None.">

## Not reviewed

<What was not checked and why (for example, "Coverage not available: package has no tests", "Windows path behavior not verified on Windows"), or "Nothing.">
````

### Format rules

- IDs are `<PREFIX>-<two digits>`, numbered per area in order of severity (most severe first), and never reused. The heading of a finding is only its ID (`### BUG-01`), so the Summary links stay stable when titles change.
- The Summary table is sorted by severity first, then by area in the order of the table in the [Overview](#overview), then by ID.
- Locations are relative to the package root (`src/...`, `test/...`). Locations in other packages use the full path from the repository root (`packages/build/src/...`).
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
