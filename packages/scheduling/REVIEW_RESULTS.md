# Review Results — `@jitar/scheduling`

| | |
| --- | --- |
| Date | 2026-12-09 |
| Branch | `897-scheduling-debt` |
| Commit | `3ad735b2` |
| Reviewer | Claude Code (Opus 5.5) |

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
| Tests (`npm run test`) | 42 passing, 0 failing, 0 skipped |
| Coverage (`npm run test-coverage`) | 100% statements, 100% branches |
| Least covered files | — (all files 100%) |

**Main use case:** `@jitar/runtime` (`ServerBuilder`, `ClientBuilder`) creates one `ScheduleManager` per server or client, starts it last and stops it first; `@jitar/services` registers the gateway's `worker monitor` (`WorkerManager`) and the worker's `worker report` (`LocalWorker`) as recurring tasks, with intervals taken from the user's service configuration (`monitorInterval`, `reportInterval`).

The package is small, cleanly structured and fully covered; the state machine of `ScheduledTask` is sound and well documented. The weakest point is input handling: intervals that come from user configuration are passed to `setTimeout` unchecked.

## Summary

| ID | Area | Severity | Verification | Title | Decision | Status |
| --- | --- | --- | --- | --- | --- | --- |
| [BUG-01](#bug-01) | Bugs | Medium | Verified | Invalid intervals make a task run about every millisecond | Both (option 3) | [x] |
| [BUG-02](#bug-02) | Bugs | Low | Verified | A concurrent `stop()` resolves before the manager is stopped | Won't fix | [x] |
| [ARC-01](#arc-01) | Architecture | Low | — | Four public task methods have no caller outside the package | Needs decision | [x] |
| [STD-01](#std-01) | Coding standards | Low | — | Type import placed before a runtime import; fixture getter style | | [x] |
| [TST-01](#tst-01) | Tests | Low | — | Removing a single task during an execution is not tested | | [x] |
| [TST-02](#tst-02) | Tests | Low | — | Floating `stop()` promises are left pending in specs | | [x] |
| [DOC-01](#doc-01) | Documentation | Low | — | `AGENTS.md` says intervals aren't user-facing and points to a missing report | | [x] |

**Totals:** 0 Critical · 0 High · 1 Medium · 6 Low

## Bugs

### BUG-01
- [x] **Invalid intervals make a task run about every millisecond** — Severity: **Medium** · Verified · **Needs decision**

**Location:** `src/ScheduledTask.ts:22-27`, `src/ScheduledTask.ts:75`, `src/ScheduleManager.ts:22-26`

**Problem:** `ScheduledTask` passes its `interval` straight to `setTimeout`. JavaScript clamps a delay of `0`, a negative value, `NaN` or a value above `2147483647` (2³¹−1, about 24.8 days) to about 1 ms. A task created with such an interval therefore runs continuously instead of rarely or never. The same holds for the manager's `stopTimeout` (`0` or negative: every stop of a running task immediately logs "did not stop within …ms").

**Evidence:** A throwaway spec with fake timers, advancing 100 ms:
- `interval = 0` → 101 executions (expected 0)
- `interval = -1000` → 101 executions
- `interval = 2 ** 31` → 100 executions

The intervals come from user configuration: `packages/runtime/src/server/ServerBuilder.ts:104` passes `configuration.monitorInterval` to `WorkerManager`, and `:122` passes `configuration.reportInterval` to `LocalWorker`. The configuration schema only checks `type: 'integer'` (`packages/configuration/src/service/definitions/GatewayConfiguration.ts:14`, `WorkerConfiguration.ts:19`), so `"reportInterval": 0` in a worker config makes the worker report to its gateway about 1000 times a second (traced, not reproduced across packages). `AGENTS.md` → Decisions defers this validation "once the manager is available to Jitar users", but the intervals already are.

**Suggested fix:** Options:
1. Validate in `ScheduledTask` (or `ScheduleManager.createTask`): reject an interval that is not an integer in `1 … 2147483647` with a specific error, e.g. `InvalidInterval` in `src/errors/` (message `Invalid interval '<n>' for scheduled task '<name>'`). Same for `stopTimeout` in the `ScheduleManager` constructor (`InvalidStopTimeout`).
2. Validate at the configuration boundary (`@jitar/configuration`: add a minimum / maximum to `monitorInterval` and `reportInterval`), and keep this package as is.
3. Both: configuration gives the user a clear error at start-up; this package guards its own contract.

**Depends on:** —

**Done when:**
- An interval of `0`, a negative value, `NaN` or a value above `2147483647` no longer results in a task running every millisecond (rejected with a specific error or by the configuration).
- Tests in `test/ScheduledTask.spec.ts` (and/or `test/ScheduleManager.spec.ts`) cover each invalid value, asserting the exact error instance.
- The "Interval validation is deferred" decision in `AGENTS.md` is updated (see DOC-01).

**Resolution:** fixed with option 3, by maintainer decision (2026-12-09), after first deferring it. `@jitar/validation` number schemes accept `minimum` / `maximum`; `monitorInterval` and `reportInterval` are limited to `1 … 2147483647` in `@jitar/configuration`. `ScheduledTask` throws `InvalidInterval` and the `ScheduleManager` constructor throws `InvalidStopTimeout` for a value that is not a whole number in that range. Specs cover each invalid value; `AGENTS.md` → Decisions updated.

---

### BUG-02
- [x] **A concurrent `stop()` resolves before the manager is stopped** — Severity: **Low** · Verified · **Needs decision**

**Location:** `src/ScheduleManager.ts:43-55`

**Problem:** `stop()` returns immediately in every state other than `STARTED`, including `STOPPING`. A second caller of `stop()` while the first is still waiting for a running execution gets a resolved promise while tasks are still executing and the state is still `STOPPING`.

**Evidence:** Throwaway spec: a started manager with a 500 ms task, advanced into an execution; `const first = manager.stop(); await manager.stop();` → `manager.state` is `'stopping'` after the second `await` (expected `'stopped'`). In the runtime, `Server` and `Client` only stop the manager from `#tearDown`, behind their own lifecycle guard, so this is not reachable today (traced). `MiddlewareManager.stop()` uses the same early return (see Out of scope), so this is a repository-wide pattern.

**Suggested fix:** Keep the stop promise in a `#stopping: Promise<void> | undefined` field and return it when `stop()` is called in `STOPPING`:

```ts
if (this.#state === States.STOPPING)
{
    return this.#stopping;
}
```

Or decide that concurrent stops are the caller's responsibility and document it in `AGENTS.md`.

**Depends on:** —

**Done when:**
- A second `stop()` during `STOPPING` resolves only when the state is `STOPPED`, or the behavior is documented as intentional.
- A test in `test/ScheduleManager.spec.ts` (`.stop()`) covers the concurrent call.

**Resolution:** won't fix — documented as intentional in `AGENTS.md` → ScheduleManager ("Concurrent stops are the caller's responsibility"), by maintainer decision on 2026-12-09.

---

## Security

No findings.

## Architecture

### ARC-01
- [x] **Four public task methods have no caller outside the package** — Severity: **Low** · — · **Needs decision**

**Location:** `src/ScheduleManager.ts:91-130`

**Problem:** `startTask`, `stopTask`, `startAllTasks` and `stopAllTasks` are public, but no other package (source or tests) calls them; `@jitar/services` and `@jitar/runtime` only use `createTask`, `removeTask`, `start`, `stop` and `state`. `startAllTasks` / `stopAllTasks` also overlap with `start` / `stop`, and `stopAllTasks` on a started manager leaves it `STARTED` with nothing running, which a status overview can't tell apart from a running manager. Each unused member is API that must be kept consistent with the lifecycle (as the `STOPPING` guards show) without a caller that needs it.

**Evidence:** `grep -rnE '\.(startTask|stopTask|startAllTasks|stopAllTasks)\(' packages/*/src packages/*/test` outside `packages/scheduling` returns nothing. `AGENTS.md` → Decisions says names "are the basis for exposing the task list later".

**Suggested fix:** Options:
1. Make `startAllTasks` / `stopAllTasks` private (`#startAllTasks`, `#stopAllTasks`), used only by `start` / `stop`, and remove `startTask` / `stopTask` until a caller (the future task list) needs them.
2. Keep them as the planned public surface, and record that in `AGENTS.md` as a decision.

**Depends on:** —

**Done when:**
- Unused members are removed or made private (with tests adjusted to go through `start` / `stop`), or `AGENTS.md` records why they stay public.

**Resolution:** fixed — `startAllTasks` / `stopAllTasks` are private (`#startAllTasks`, `#stopAllTasks`); `startTask` / `stopTask` are removed until needed (ESLint's `no-unused-private-class-members` doesn't allow keeping them as unused private methods). Specs and `AGENTS.md` (members table, "Minimal public API" decision) updated.

---

## Coding Standards

### STD-01
- [x] **Type import placed before a runtime import; fixture getter style** — Severity: **Low** · —

**Location:** `src/ScheduleManager.ts:7-9`, `test/fixtures/MemoryTask.ts:15-18`

**Problem:**
- In `ScheduleManager.ts`, `import type Task from './types/Task';` comes before the runtime import `import ScheduledTask from './ScheduledTask';`. The `implementation` skill → Imports puts types in the last block.
- `MemoryTask.executions` is a multi-line getter with a return type (`get executions(): number`). The `write-test` skill asks fixtures to follow the source style, where getters are single-line without a return type.

**Suggested fix:** Move `import ScheduledTask from './ScheduledTask';` above the `import type Task` line, and write `get executions() { return this.#executions; }`.

**Done when:**
- Both locations follow the conventions; `npm run lint` and `npm run test` pass.

**Resolution:** fixed — `ScheduledTask` import moved above the `Task` type import; `MemoryTask.executions` is a single-line getter without a return type.

---

## Tests

### TST-01
- [x] **Removing a single task during an execution is not tested** — Severity: **Low** · —

**Location:** `test/ScheduleManager.spec.ts:178-202`

**Problem:** `removeTask` is only tested on scheduled (idle) tasks (`stopTask` was removed with ARC-01). Its documented behavior during an execution — wait for the execution, or log `Scheduled task '<name>' did not stop within <n>ms` after `stopTimeout` — is only tested through `stop()`. `removeTask` during an execution is exactly how `WorkerManager.stop()` and `LocalWorker`'s deregistration use the package. Also untested: the default `stopTimeout` of 5000 ms, and `createTask` on a stopped manager (registered, never started).

**Suggested fix:** Add to `test/ScheduleManager.spec.ts`, using the existing `SLOW` / `LIMITED` fixtures:
- `.removeTask(name)`: "should wait for a running execution to finish" and "should log a warning when the task does not stop within the limit".
- `.createTask(...)`: "should not start the task when the manager is stopped".

**Done when:**
- The cases above exist and pass.

**Resolution:** fixed — rechecked after ARC-01: the `stopTask` cases no longer apply; the `removeTask` and stopped-manager cases did. Added `.removeTask(name)` "should wait for a running execution to finish" (fails when `removeTask` doesn't await the stop) and "should log a warning when the task does not stop within the limit", and `.createTask(...)` "should not start the task when the manager is stopped". The default `stopTimeout` (5000 ms) is still only covered implicitly.

---

### TST-02
- [x] **Floating `stop()` promises are left pending in specs** — Severity: **Low** · —

**Location:** `test/ScheduleManager.spec.ts:48`, `test/ScheduledTask.spec.ts:73`, `test/ScheduledTask.spec.ts:179`, `test/ScheduledTask.spec.ts:226`, `test/ScheduledTask.spec.ts:238`

**Problem:** These tests call `stop()` on a task with a running execution without storing or awaiting the promise. The execution waits on a fake timer that is never advanced before `vi.useRealTimers()` runs in `afterEach`, so the promise stays pending forever. It does no harm today, but a rejection would go unnoticed, and a reader can't tell whether not awaiting is intentional (it is: the state is asserted while the stop is in progress).

**Suggested fix:** Store the promise (`const promise = slowManager.stop();`), and at the end of the test advance the timers by the task duration and `await promise`, as the `.stop()` specs already do. Where only the intermediate state matters, a short comment saying so is enough.

**Done when:**
- No spec leaves a `stop()` promise unawaited without a comment explaining why.

**Resolution:** fixed — rechecked after ARC-01: all five locations still applied. Every `stop()` promise is now stored and awaited after advancing the timers; the two "stopping" state tests read the state before finishing the stop.

---

## Documentation

### DOC-01
- [x] **`AGENTS.md` says intervals aren't user-facing and points to a missing report** — Severity: **Low** · —

**Location:** `AGENTS.md` (Purpose; Architecture → Decisions → "Interval validation is deferred")

**Problem:** The decision says interval validation waits until "the manager is available to Jitar users", and the Purpose says the package "is not (yet) available to Jitar users". The manager isn't, but the intervals are: `monitorInterval` and `reportInterval` in the service configuration go straight to `createTask` (see BUG-01). The decision also points to `REVIEW_RESULTS.md → BUG-01`, which didn't exist before this review.

**Suggested fix:** After deciding BUG-01, rewrite the decision: either describe where intervals are validated, or state explicitly that invalid configured intervals are accepted and why. Keep the reference to `REVIEW_RESULTS.md → BUG-01` only while that finding is open.

**Depends on:** BUG-01

**Done when:**
- `AGENTS.md` describes the actual handling of configured intervals, and every reference in it points to something that exists.

**Resolution:** fixed — `AGENTS.md` → Decisions now states that intervals are not validated while the manager is internal, and that validation must be added before it becomes available to users. `REVIEW_RESULTS.md` now exists, so the BUG-01 reference resolves. Superseded by the BUG-01 fix: the decision now describes where intervals are validated.

---

## Improvements

No findings.

## Out of scope

- **Medium** — `packages/configuration/src/service/definitions/WorkerConfiguration.ts:19`, `packages/configuration/src/service/definitions/GatewayConfiguration.ts:14` — `reportInterval` / `monitorInterval` accept any integer (0, negative, > 2³¹−1), which makes the scheduled task run about every millisecond (see BUG-01).
- **Low** — `packages/middleware/src/MiddlewareManager.ts:54-59` — `stop()` returns immediately while `STOPPING`, so a concurrent caller resolves before the stop finishes (same pattern as BUG-02; traced, not reproduced).

## Not reviewed

- Behavior in a real browser bundle: the `typeof timeout === 'object'` check for `unref` was only checked through the existing stubbed-`setTimeout` test.
- Cross-package impact of BUG-01 (worker report / monitor running every millisecond) was traced, not run.
