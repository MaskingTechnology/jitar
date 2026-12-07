
import { VALUES } from './values.fixture';

// Counts its executions, so tests can verify when the task has run
export class MemoryTask
{
    readonly #error: Error | undefined;

    #executions = 0;

    constructor(error?: Error)
    {
        this.#error = error;
    }

    get executions(): number
    {
        return this.#executions;
    }

    execute = async (): Promise<void> =>
    {
        this.#executions++;

        if (this.#error !== undefined)
        {
            throw this.#error;
        }
    };

    clear(): void
    {
        this.#executions = 0;
    }
}

const defaultTask = new MemoryTask();
const customTask = new MemoryTask();
const failingTask = new MemoryTask(new Error(VALUES.FAILURE_MESSAGE));
const firstTask = new MemoryTask();
const secondTask = new MemoryTask();
const keptTask = new MemoryTask();
const removableTask = new MemoryTask();
const singleTask = new MemoryTask();

export const TASKS =
{
    DEFAULT: defaultTask,
    CUSTOM: customTask,
    FAILING: failingTask,
    FIRST: firstTask,
    SECOND: secondTask,
    KEPT: keptTask,
    REMOVABLE: removableTask,
    SINGLE: singleTask
};
