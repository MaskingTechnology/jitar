
import { ERRORS } from './errors.fixture';

// Records whether it has been called
export class MemoryTask
{
    #called = false;

    get called() { return this.#called; }

    readonly run = async (): Promise<void> =>
    {
        this.#called = true;
    };
}

export const TASKS =
{
    START: new MemoryTask(),
    START_STARTED: new MemoryTask(),
    STOP: new MemoryTask(),
    STOP_STOPPED: new MemoryTask(),
    START_AFTER_FAILED_STOP: new MemoryTask(),
    FAILING: async (): Promise<void> => { throw ERRORS.TASK; }
};
