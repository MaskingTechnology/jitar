
import { Logger, LogLevels } from '@jitar/logging';
import { ScheduledTask, ScheduleManager } from '@jitar/scheduling';

type Task = () => Promise<void>;

const logger = new Logger(LogLevels.FATAL);

// Never runs on its own, the tests execute it when needed
export class TestScheduledTask extends ScheduledTask
{
    readonly #task: Task;

    #started = false;

    constructor(task: Task, interval?: number)
    {
        super(logger, task, interval);

        this.#task = task;
    }

    get started() { return this.#started; }

    start(): void
    {
        this.#started = true;
    }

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
    readonly #tasks: TestScheduledTask[] = [];

    constructor()
    {
        super(logger);
    }

    get lastTask() { return this.#tasks.at(-1) as TestScheduledTask; }

    create(task: Task, interval?: number): TestScheduledTask
    {
        const scheduledTask = new TestScheduledTask(task, interval);

        this.#tasks.push(scheduledTask);

        return scheduledTask;
    }
}
