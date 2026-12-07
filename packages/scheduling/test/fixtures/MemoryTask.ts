
export default class MemoryTask
{
    readonly #error: Error | undefined;
    readonly #duration: number;

    #executions = 0;

    constructor(error?: Error, duration = 0)
    {
        this.#error = error;
        this.#duration = duration;
    }

    get executions(): number
    {
        return this.#executions;
    }

    execute = async (): Promise<void> =>
    {
        this.#executions++;

        if (this.#duration > 0)
        {
            await new Promise(resolve => setTimeout(resolve, this.#duration));
        }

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
