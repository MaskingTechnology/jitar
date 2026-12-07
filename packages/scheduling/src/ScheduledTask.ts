
import { Logger } from '@jitar/logging';

import Task from './types/Task';

const DEFAULT_INTERVAL = 5000;

export default class ScheduledTask
{
    readonly #logger: Logger;
    readonly #task: Task;
    readonly #interval: number;

    #timeout: ReturnType<typeof setTimeout> | null = null;

    constructor(logger: Logger, task: Task, interval = DEFAULT_INTERVAL)
    {
        this.#logger = logger;
        this.#task = task;
        this.#interval = interval;
    }

    start(): void
    {
        if (this.#timeout !== null)
        {
            return;
        }

        this.#scheduleNextExecution();
    }

    stop(): void
    {
        if (this.#timeout === null)
        {
            return;
        }

        clearTimeout(this.#timeout);

        this.#timeout = null;
    }

    #scheduleNextExecution(): void
    {
        const timeout = setTimeout(async () =>
        {
            await this.#executeTask();

            // The task was stopped (or restarted) during its execution
            if (this.#timeout !== timeout)
            {
                return;
            }

            this.#scheduleNextExecution();

        }, this.#interval);

        timeout.unref();

        this.#timeout = timeout;
    }

    async #executeTask(): Promise<void>
    {
        try
        {
            await this.#task();
        }
        catch (error: unknown)
        {
            this.#logger.warn('Scheduled task failed', error);
        }
    }
}
