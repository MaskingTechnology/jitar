
import type { Logger } from '@jitar/logging';

import States from './definitions/States';
import type { State } from './definitions/States';

import type Task from './types/Task';

import ScheduledTask from './ScheduledTask';

const DEFAULT_STOP_TIMEOUT = 5000;

export default class ScheduleManager
{
    readonly #scheduledTasks = new Map<string, ScheduledTask>();

    readonly #logger: Logger;
    readonly #stopTimeout: number;

    #state: State = States.CREATED;

    constructor(logger: Logger, stopTimeout = DEFAULT_STOP_TIMEOUT)
    {
        this.#logger = logger;
        this.#stopTimeout = stopTimeout;
    }

    get state() { return this.#state; }

    start(): void
    {
        // The lifecycle is one-shot, a stopped manager cannot be started again
        if (this.#state !== States.CREATED)
        {
            return;
        }

        this.#state = States.STARTED;

        this.startAllTasks();
    }

    async stop(): Promise<void>
    {
        if (this.#state !== States.STARTED)
        {
            return;
        }

        this.#state = States.STOPPING;

        await this.stopAllTasks();

        this.#state = States.STOPPED;
    }

    createTask(name: string, task: Task, interval?: number): void
    {
        if (this.#scheduledTasks.has(name))
        {
            this.#logger.warn(`Scheduled task '${name}' already exists`);

            return;
        }

        const scheduledTask = new ScheduledTask(this.#logger, name, task, interval);

        this.#scheduledTasks.set(name, scheduledTask);

        // Tasks are only created when they need to run, so a started manager starts them immediately
        if (this.#state === States.STARTED)
        {
            scheduledTask.start();
        }
    }

    async removeTask(name: string): Promise<void>
    {
        const scheduledTask = this.#getScheduledTask(name);

        if (scheduledTask === undefined)
        {
            return;
        }

        this.#scheduledTasks.delete(name);

        await this.#stopScheduledTask(scheduledTask);
    }

    startTask(name: string): void
    {
        if (this.#state !== States.STARTED)
        {
            return;
        }

        const scheduledTask = this.#getScheduledTask(name);

        scheduledTask?.start();
    }

    async stopTask(name: string): Promise<void>
    {
        const scheduledTask = this.#getScheduledTask(name);

        if (scheduledTask === undefined)
        {
            return;
        }

        await this.#stopScheduledTask(scheduledTask);
    }

    startAllTasks(): void
    {
        if (this.#state !== States.STARTED)
        {
            return;
        }

        this.#scheduledTasks.forEach(scheduledTask => scheduledTask.start());
    }

    async stopAllTasks(): Promise<void>
    {
        const promises = [...this.#scheduledTasks.values()].map(scheduledTask => this.#stopScheduledTask(scheduledTask));

        await Promise.all(promises);
    }

    #getScheduledTask(name: string): ScheduledTask | undefined
    {
        const scheduledTask = this.#scheduledTasks.get(name);

        if (scheduledTask === undefined)
        {
            this.#logger.warn(`Scheduled task '${name}' not found`);
        }

        return scheduledTask;
    }

    async #stopScheduledTask(scheduledTask: ScheduledTask): Promise<void>
    {
        let timeout: ReturnType<typeof setTimeout> | undefined;

        const limit = new Promise<boolean>(resolve =>
        {
            timeout = setTimeout(() => resolve(false), this.#stopTimeout);
        });

        const stopped = await Promise.race([scheduledTask.stop().then(() => true), limit]);

        clearTimeout(timeout);

        // The execution keeps running in the background, and the task stops when it finishes
        if (stopped === false)
        {
            this.#logger.warn(`Scheduled task '${scheduledTask.name}' did not stop within ${this.#stopTimeout}ms`);
        }
    }
}
