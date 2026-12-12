
import { Logger, LogLevels } from '@jitar/logging';
import { ScheduleManager } from '@jitar/scheduling';

type Task = () => Promise<void>;

const logger = new Logger(LogLevels.FATAL);

// Never runs on its own, the tests execute it when needed
export class TestScheduledTask
{
    readonly #task: Task;

    #started = true;

    constructor(task: Task)
    {
        this.#task = task;
    }

    get started() { return this.#started; }

    stop(): void
    {
        this.#started = false;
    }

    execute(): Promise<void>
    {
        return this.#task();
    }
}

export class TestScheduleManager extends ScheduleManager
{
    readonly #tasks = new Map<string, TestScheduledTask>();

    #lastTask: TestScheduledTask | undefined;

    constructor()
    {
        super(logger);
    }

    get lastTask() { return this.#lastTask as TestScheduledTask; }

    get hasTask() { return this.#lastTask !== undefined; }

    createTask(name: string, task: Task): void
    {
        const scheduledTask = new TestScheduledTask(task);

        this.#tasks.set(name, scheduledTask);
        this.#lastTask = scheduledTask;
    }

    async removeTask(name: string): Promise<void>
    {
        this.#tasks.get(name)?.stop();

        this.#tasks.delete(name);
    }
}
