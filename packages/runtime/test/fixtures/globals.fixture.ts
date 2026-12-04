
type RunFunction = (fqn: string, versionNumber: string, args: Record<string, unknown>, sourceRequest?: unknown) => Promise<unknown>;

const globals = globalThis as Record<string, unknown>;

// Only one runtime can be registered per process, and a runtime never releases the globals (not even on stop).
// Tests reset the globals after each runtime they build, so the next test can build one.
export function resetGlobals(): void
{
    delete globals.__run;
    delete globals.ProcedureNotAccessible;
}

export const GLOBALS =
{
    get RUN() { return globals.__run as RunFunction; },
    get PROCEDURE_NOT_ACCESSIBLE() { return globals.ProcedureNotAccessible; }
};
