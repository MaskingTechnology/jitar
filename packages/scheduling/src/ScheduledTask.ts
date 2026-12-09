
import type { Logger } from '@jitar/logging';

import TaskStates from './definitions/TaskStates';
import type { TaskState } from './definitions/TaskStates';
import TimeoutLimits from './definitions/TimeoutLimits';
import InvalidInterval from './errors/InvalidInterval';

import type Task from './types/Task';

const DEFAULT_INTERVAL = 5000;

export default class ScheduledTask
{
    readonly #logger: Logger;
    readonly #name: string;
    readonly #task: Task;
    readonly #interval: number;

    #state: TaskState = TaskStates.STOPPED;
    #timeout: ReturnType<typeof setTimeout> | undefined;
    #execution: Promise<void> | undefined;

    constructor(logger: Logger, name: string, task: Task, interval = DEFAULT_INTERVAL)
    {
        if (Number.isInteger(interval) === false || interval < TimeoutLimits.MINIMUM || interval > TimeoutLimits.MAXIMUM)
        {
            throw new InvalidInterval(name, interval);
        }

        this.#logger = logger;
        this.#name = name;
        this.#task = task;
        this.#interval = interval;
    }

    get name() { return this.#name; }

    get state() { return this.#state; }

    start(): void
    {
        // The running execution schedules the next one when it finishes, so executions never overlap
        if (this.#state === TaskStates.STOPPING)
        {
            this.#state = TaskStates.EXECUTING;

            return;
        }

        if (this.#state !== TaskStates.STOPPED)
        {
            return;
        }

        this.#scheduleNextExecution();
    }

    async stop(): Promise<void>
    {
        if (this.#state === TaskStates.SCHEDULED)
        {
            clearTimeout(this.#timeout);

            this.#timeout = undefined;
            this.#state = TaskStates.STOPPED;

            return;
        }

        if (this.#state === TaskStates.EXECUTING)
        {
            this.#state = TaskStates.STOPPING;
        }

        await this.#execution;
    }

    #scheduleNextExecution(): void
    {
        this.#state = TaskStates.SCHEDULED;
        this.#timeout = setTimeout(() => this.#run(), this.#interval);

        // Only Node.js returns an object, that would keep the process alive. Browsers return a number.
        if (typeof this.#timeout === 'object')
        {
            this.#timeout.unref();
        }
    }

    async #run(): Promise<void>
    {
        this.#timeout = undefined;
        this.#state = TaskStates.EXECUTING;
        this.#execution = this.#executeTask();

        await this.#execution;

        this.#completeExecution();
    }

    async #executeTask(): Promise<void>
    {
        this.#logger.debug(`Executing scheduled task '${this.#name}'`);

        try
        {
            await this.#task();
        }
        catch (error: unknown)
        {
            this.#logger.warn(`Scheduled task '${this.#name}' failed`, error);
        }
    }

    #completeExecution(): void
    {
        this.#execution = undefined;

        // The task was stopped during its execution
        if (this.#state === TaskStates.STOPPING)
        {
            this.#state = TaskStates.STOPPED;

            return;
        }

        this.#scheduleNextExecution();
    }
}
