# Review Results — `@jitar/cli`

| | |
| --- | --- |
| Date | 2026-12-09 |
| Branch | `893-serialization-debt` |
| Commit | `8467d91b` |
| Reviewer | Qwen |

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
| Build and type check (`npm run build`) | ✅ passes |
| Lint (`npm run lint`) | ✅ clean |
| Tests (`npm run test`) | 6 passing, 0 failing, 0 skipped |
| Coverage (`npm run test-coverage`) | 93.75% statements, 100% branches, 87.5% functions — but only `ArgumentProcessor.ts` is reached by the suite |
| Least covered files | Every other source file (`Cli.ts`, `CommandRunner.ts`, `Command.ts`, `Option.ts`, all six commands, both errors) has 0% coverage — no spec imports them |

**Main use case:** the `jitar` command. The `jitar` umbrella package (`packages/jitar/src/cli.ts`) imports `Cli` from `@jitar/cli` and runs it through its `bin` entry (`dist/cli.js`). The CLI parses `process.argv`, routes to a command handler (`build`, `init`, `start`, `help`, `about`, `version`) and delegates the real work to `@jitar/build`, `@jitar/init`, `@jitar/configuration`, `@jitar/http`, `@jitar/runtime`, `@jitar/sourcing` and `@jitar/logging`.

The package is a thin, cleanly separated routing layer, and its argument parsing is solid. Its weakest areas are test coverage (only the internal `ArgumentProcessor` is tested; the public `Cli` and every command are untested) and two real defects: the `version` command reports the wrong version in the package's own dist layout, and the `getOptionalArgument` generic collapses the option value type to `undefined`.

## Summary

| ID | Area | Severity | Verification | Title | Decision | Status |
| --- | --- | --- | --- | --- | --- | --- |
| [BUG-01](#bug-01) | Bugs | Medium | Verified | `ShowVersion` reports `0.0.0` when the package is consumed from its own `dist` | | [ ] |
| [IMP-01](#imp-01) | Improvements | Medium | Verified | `getOptionalArgument` return type collapses to the default's type, hiding the value type | | [ ] |
| [STD-01](#std-01) | Coding standards | Low | — | `CommandRunner` imports `ArgumentProcessor` under the alias `ArgumentManager` | | [ ] |
| [STD-02](#std-02) | Coding standards | Low | — | Relative imports are not sorted alphabetically in three files | | [ ] |
| [STD-03](#std-03) | Coding standards | Low | — | `StartServer` imports type-only symbols without the `type` modifier | | [ ] |
| [STD-04](#std-04) | Coding standards | Low | — | `ShowHelp` uses a truthiness check on `option.defaultValue` | | [ ] |
| [TST-01](#tst-01) | Tests | Low | — | The only exported component (`Cli`) has no spec | | [ ] |
| [TST-02](#tst-02) | Tests | Low | — | Error assertions use `new Error(...)` instead of the exact error class | | [ ] |
| [IMP-02](#imp-02) | Improvements | Low | — | `#parseLogLevel` is duplicated between `BuildApp` and `StartServer` | | [ ] |
| [IMP-03](#imp-03) | Improvements | Low | — | `Option.defaultValue` is decorative — advertised in help but never applied at runtime | | [ ] |

**Totals:** 0 Critical · 0 High · 2 Medium · 8 Low

## Bugs

### BUG-01
- [ ] **`ShowVersion` reports `0.0.0` when the package is consumed from its own `dist`** — Severity: **Medium** · Verified

**Location:** `src/commands/ShowVersion.ts:9`

**Problem:** `ShowVersion` resolves the version with `createRequire(import.meta.url)` and `require('../package.json')`. From the compiled `dist/commands/ShowVersion.js`, the relative path `../package.json` points at `dist/package.json`, which does not exist — the real `package.json` sits two levels up, at the package root. The `catch` swallows the resulting `MODULE_NOT_FOUND` and falls back to `0.0.0`, so `jitar version` prints `v0.0.0` whenever the package is consumed from its own build output (or run from `src` via `tsx`/Vitest). It only reports the correct version when the code is bundled into a single-file `dist/cli.js` by the `jitar` umbrella, where `../package.json` happens to resolve to `packages/jitar/package.json`.

**Evidence:** Running the compiled command from the package's own dist prints `v0.0.0`:

```
node --input-type=module -e "import ShowVersion from './dist/commands/ShowVersion.js'; await new ShowVersion().execute(...)"
→ v0.0.0
```

The bundled form resolves correctly: `createRequire` from `packages/jitar/dist/cli.js` on `../package.json` returns `0.13.1`. There is no single relative path that works for both layouts, because the umbrella's rollup step flattens the directory structure.

**Suggested fix:** Resolve the version robustly regardless of directory depth — walk up from the module's location until a `package.json` with a `version` field is found:

```ts
#getVersionNumber(): string
{
    let dir = path.dirname(fileURLToPath(import.meta.url));

    while (true)
    {
        try
        {
            const { version } = require(path.join(dir, 'package.json')) as { version?: string };

            if (version !== undefined)
            {
                return version;
            }
        }
        catch
        {
            // no package.json in this directory, keep walking up
        }

        const parent = path.dirname(dir);

        if (parent === dir)
        {
            return UNKNOWN_VERSION;
        }

        dir = parent;
    }
}
```

(Requires importing `path` and `fileURLToPath` from `node:path` / `node:url`.) Alternatively, inject the version at build time with `@rollup/plugin-replace`, which the `jitar` package already uses.

**Done when:**
- `jitar version` prints the real version (e.g. `v0.13.1`) when the package is imported from its own `dist` and when run from `src`.
- A spec asserts the resolved version for a fixture directory layout, and the fallback to `0.0.0` is covered.

**Resolution:**

---

## Security

No findings.

## Architecture

No findings.

## Coding Standards

### STD-01
- [ ] **`CommandRunner` imports `ArgumentProcessor` under the alias `ArgumentManager`** — Severity: **Low** · —

**Location:** `src/CommandRunner.ts:13`, `src/CommandRunner.ts:29`

**Problem:** The class is named `ArgumentProcessor` (and the file is `ArgumentProcessor.ts`), but `CommandRunner` imports it as `ArgumentManager` and uses that name in the `run(name, args)` signature. Every other file (`Command.ts`, all six commands) refers to it as `ArgumentProcessor`. The alias is a gratuitous deviation from the class name and makes the two names look like separate types.

**Evidence:** `src/CommandRunner.ts:13` — `import ArgumentManager from './ArgumentProcessor';`, and `src/CommandRunner.ts:29` — `run(name: string, args: ArgumentManager): Promise<void>`.

**Suggested fix:** Import and use the real name:

```ts
import ArgumentProcessor from './ArgumentProcessor';

// ...

run(name: string, args: ArgumentProcessor): Promise<void>
```

**Done when:**
- `CommandRunner` references the type by its declared name `ArgumentProcessor`, consistent with the rest of the package.
- `npm run lint` passes.

**Resolution:**

---

### STD-02
- [ ] **Relative imports are not sorted alphabetically in three files** — Severity: **Low** · —

**Location:** `src/CommandRunner.ts:4-13`, `src/commands/InitApp.ts:4-5`, `src/commands/ShowAbout.ts:2-3`

**Problem:** `CODING_STANDARDS.md` → Imports: "Imports per import block are sorted alphabetically." Three files violate this:

- `CommandRunner.ts` lists the `commands/` group as `ShowHelp`, `ShowAbout`, `ShowVersion`, `InitApp`, `BuildApp`, `StartServer` (alphabetical would be `BuildApp`, `InitApp`, `ShowAbout`, `ShowHelp`, `ShowVersion`, `StartServer`), and places the root-level `ArgumentProcessor` import after `errors/`, splitting the two root-level imports (`Command` and `ArgumentProcessor`) apart.
- `InitApp.ts` and `ShowAbout.ts` both import `Command` before `ArgumentProcessor`, although `ArgumentProcessor` sorts first.

**Evidence:** `src/commands/InitApp.ts:4-5`:

```ts
import Command from '../Command';
import ArgumentProcessor from '../ArgumentProcessor';
```

(`ArgumentProcessor` < `Command` alphabetically, so the order is reversed.)

**Suggested fix:** Sort the relative imports alphabetically within each block, and keep root-level imports grouped together:

```ts
import ArgumentProcessor from '../ArgumentProcessor';
import Command from '../Command';
```

**Done when:**
- Every file's relative imports are sorted alphabetically.
- `npm run lint` passes.

**Resolution:**

---

### STD-03
- [ ] **`StartServer` imports type-only symbols without the `type` modifier** — Severity: **Low** · —

**Location:** `src/commands/StartServer.ts:2`

**Problem:** `CODING_STANDARDS.md` → Imports: "Use `import type` for type-only imports." `StartServer.ts` imports `RuntimeConfiguration` and `ServiceConfiguration` — both used only as type annotations in `#buildServer` — as value imports, while the same file correctly uses inline `type` modifiers for `LogLevel` and `HttpConfiguration`. The inconsistency means the compiler treats two pure types as values.

**Evidence:** `src/commands/StartServer.ts:2`:

```ts
import { LocalConfigurationManager, RuntimeConfiguration, ServiceConfiguration } from '@jitar/configuration';
```

`RuntimeConfiguration` and `ServiceConfiguration` appear only in the `#buildServer(runtimeConfiguration: RuntimeConfiguration, serviceConfiguration: ServiceConfiguration, ...)` signature.

**Suggested fix:** Mark the type-only imports:

```ts
import { LocalConfigurationManager, type RuntimeConfiguration, type ServiceConfiguration } from '@jitar/configuration';
```

**Done when:**
- `RuntimeConfiguration` and `ServiceConfiguration` are imported with the `type` modifier, consistent with `LogLevel` and `HttpConfiguration` in the same file.
- `npm run lint` passes.

**Resolution:**

---

### STD-04
- [ ] **`ShowHelp` uses a truthiness check on `option.defaultValue`** — Severity: **Low** · —

**Location:** `src/commands/ShowHelp.ts:79`

**Problem:** `CODING_STANDARDS.md` → General Constructs: "Use explicit comparisons instead of truthiness." The line

```ts
const defaultValue = option.defaultValue ? `default: ${option.defaultValue}` : 'no default value';
```

relies on truthiness of an `unknown`-typed value. A defined-but-falsy default (e.g. the empty string) would be reported as "no default value" instead of showing it. An explicit comparison against `undefined` states the intent and is not vulnerable to falsy values.

**Evidence:** `src/commands/ShowHelp.ts:79` (the `Option.defaultValue` field is typed `unknown` in `src/Option.ts:6`).

**Suggested fix:** Compare explicitly:

```ts
const defaultValue = option.defaultValue === undefined ? 'no default value' : `default: ${option.defaultValue}`;
```

**Done when:**
- The default-value branch uses an explicit comparison instead of truthiness.
- `npm run lint` passes.

**Resolution:**

---

## Tests

### TST-01
- [ ] **The only exported component (`Cli`) has no spec** — Severity: **Low** · —

**Location:** `test/` (missing specs for `Cli.ts`, `CommandRunner.ts`, and all six commands)

**Problem:** The package's public surface is a single export, `Cli` (`src/index.ts:2`). Yet the only spec in the package is `test/ArgumentProcessor.spec.ts`, which tests an internal class that is not part of the public API. `Cli.start()`, `CommandRunner.run()`, and every command (`BuildApp`, `InitApp`, `ShowAbout`, `ShowHelp`, `ShowVersion`, `StartServer`) have no tests at all, so the routing logic, the default-to-`help` behavior, and the `CommandNotFound` / `MissingArgument` error paths are unverified.

**Evidence:** `ls test/` shows only `ArgumentProcessor.spec.ts` and `fixtures/`. The coverage run reports a single covered file (`ArgumentProcessor.ts`); no spec imports `Cli`, `CommandRunner`, or any command.

**Suggested fix:** Add specs mirroring `src/`: `test/Cli.spec.ts`, `test/CommandRunner.spec.ts`, and `test/commands/<Command>.spec.ts` for each command. Use handwritten test doubles (per the `write-test` skill, no `vi.fn()` / `vi.mock()`): a fake `ArgumentProcessor`-shaped object for command `execute` tests, and a stub command set for `CommandRunner` routing tests. Cover the success path, the missing-argument error, and the unknown-command error for each command.

**Done when:**
- Every public member of `Cli` and every command has at least one success and one error case.
- `npm run test` passes and coverage includes the previously untested files.

**Resolution:**

---

### TST-02
- [ ] **Error assertions use `new Error(...)` instead of the exact error class** — Severity: **Low** · —

**Location:** `test/ArgumentProcessor.spec.ts:35`, `test/ArgumentProcessor.spec.ts:42`

**Problem:** The `write-test` skill requires asserting the **exact** error instance: "Errors are asserted as exact instances." Both error cases assert against a plain `Error`:

```ts
expect(run).toThrow(new Error("Missing argument 'second'"));
```

but the code throws `MissingArgument` (a subclass of `Error`). Asserting against the base `Error` is a weak assertion — it would pass for any error subclass carrying the same message, and it does not pin the error class the package actually throws.

**Evidence:** `test/ArgumentProcessor.spec.ts:35` and `:42` assert `new Error("Missing argument '...'")`; `src/ArgumentProcessor.ts:33` throws `new MissingArgument(name)`.

**Suggested fix:** Import and assert the exact class:

```ts
import MissingArgument from '../src/errors/MissingArgument';

// ...

expect(run).toThrow(new MissingArgument('second'));
```

**Done when:**
- Both error cases assert `new MissingArgument(...)` (the exact instance, including its constructor argument).
- `npm run test` passes.

**Resolution:**

---

## Documentation

No findings.

## Improvements

### IMP-01
- [ ] **`getOptionalArgument` return type collapses to the default's type, hiding the value type** — Severity: **Medium** · Verified · **Needs decision**

**Location:** `src/ArgumentProcessor.ts:39-42`

**Problem:** The signature

```ts
getOptionalArgument<T>(name: string, defaultValue: T): T
```

infers `T` from the `defaultValue` argument. Every caller in this package passes `undefined` as the default (e.g. `args.getOptionalArgument('--env-file', undefined)`), so `T` is inferred as `undefined` and the declared return type collapses to `undefined` — even though at runtime the method returns a **string** whenever the flag is present. The type system therefore cannot see the string and cannot catch mistakes such as treating the result as always `undefined`. The `as T` cast in the implementation (`this.#args.get(name) as T`) is an unchecked assertion that hides the mismatch.

**Evidence:** Verified with the compiler. Given `const envFile = processor.getOptionalArgument('--env-file', undefined);`, the static type of `envFile` is `undefined`:

```
const check: string = envFile;
→ error TS2322: Type 'undefined' is not assignable to type 'string'.
```

At runtime, however, `--env-file=.env` makes the method return `'.env'` (a string). The declared type and the runtime type disagree.

**Suggested fix:** Make the return type reflect both the value and the default. The simplest option is to drop the generic and return `string | undefined`, letting callers apply their own fallback:

```ts
getOptionalArgument(name: string): string | undefined
{
    return this.#args.get(name);
}
```

Callers then write `args.getOptionalArgument('--env-file')` and pass the result (typed `string | undefined`) straight to the downstream API, which already accepts `string | undefined`. If a non-string default is ever needed, reintroduce a generic that returns `string | T` rather than `T`.

**Depends on:** —.

**Done when:**
- The declared return type of `getOptionalArgument` matches its runtime type (`string | undefined`), and no unchecked `as` cast remains in the method.
- A spec covers both branches (flag present returns the value, flag absent returns the default).

**Resolution:**

---

### IMP-02
- [ ] **`#parseLogLevel` is duplicated between `BuildApp` and `StartServer`** — Severity: **Low** · —

**Location:** `src/commands/BuildApp.ts:39-49`, `src/commands/StartServer.ts:93-103`

**Problem:** Both commands declare an identical private `#parseLogLevel(logLevel: string | undefined): LogLevel | undefined` method (same `undefined` guard, same `new LogLevelParser().parse(...)` call) and an identical `--log-level` option declaration. The duplication means a change to log-level handling must be made in two places.

**Evidence:** `src/commands/BuildApp.ts:39-49` and `src/commands/StartServer.ts:93-103` contain byte-identical `#parseLogLevel` methods and matching option entries.

**Suggested fix:** Extract a shared helper (e.g. `src/utils/parseLogLevel.ts`) that both commands import, or move the parsing into a small `LogLevelResolver` used by both. Keep the option declarations in one place if they stay identical.

**Done when:**
- Log-level parsing exists in a single shared module used by both commands.
- `npm run test` and `npm run lint` pass.

**Resolution:**

---

### IMP-03
- [ ] **`Option.defaultValue` is decorative — advertised in help but never applied at runtime** — Severity: **Low** · —

**Location:** `src/Option.ts:6`, `src/commands/BuildApp.ts:13-18`, `src/commands/StartServer.ts:26-33`

**Problem:** The `Option` type declares a `defaultValue?: unknown` field, and commands populate it (e.g. `{ key: '--config', ..., defaultValue: 'jitar.json' }`, `{ key: '--log-level', ..., defaultValue: 'info' }`). `ShowHelp` renders that value in the options listing. But no command ever reads `option.defaultValue` at runtime: each `execute` calls `getOptionalArgument(key, undefined)` and relies on the downstream package to supply the real default. The advertised default is therefore a second, unenforced source of truth. It happens to match today (e.g. `getRuntimeConfiguration(undefined)` defaults to `./jitar.json`, and `Logger` defaults to `LogLevels.INFO`), but the two can drift silently, and the advertised `'info'` is a string while the actual `LogLevel` is a number (`0`–`4`).

**Evidence:** `src/Option.ts:6` declares `defaultValue?: unknown`; `src/commands/BuildApp.ts:22-25` and `src/commands/StartServer.ts:37-41` pass `undefined` as the default to `getOptionalArgument`, never `option.defaultValue`.

**Suggested fix:** Either wire the declared defaults through (read `option.defaultValue` when calling the downstream API) or remove the field from `Option` and the option declarations, and state the defaults only in the `description` text. Pick one source of truth.

**Done when:**
- There is a single source of truth for each option's default, and the help output matches the value actually applied at runtime.
- `npm run test` and `npm run lint` pass.

**Resolution:**

---

## Out of scope

None.

## Not reviewed

- Coverage is unavailable for most of the package: only `ArgumentProcessor.ts` is reached by the existing suite, so the runtime behavior of `Cli`, `CommandRunner` and the six commands was assessed by reading the code and tracing the downstream contracts, not by execution.
- The behavior of the delegated packages (`@jitar/build`, `@jitar/init`, `@jitar/configuration`, `@jitar/http`, `@jitar/runtime`, `@jitar/sourcing`, `@jitar/logging`) was reviewed only at the level of their public signatures as called by the CLI; their internal implementations were not audited.
- Windows path behavior (e.g. `ShowVersion`'s relative `package.json` resolution under a different drive/root layout) was not verified on Windows.