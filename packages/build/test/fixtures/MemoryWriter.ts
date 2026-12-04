
// Records all log messages, so the tests can verify what is logged.
export default class MemoryWriter
{
    #messages: string[] = [];

    get messages() { return this.#messages; }

    debug(message: string): void
    {
        this.#messages.push(message);
    }

    info(message: string): void
    {
        this.#messages.push(message);
    }

    warn(message: string): void
    {
        this.#messages.push(message);
    }

    error(message: string): void
    {
        this.#messages.push(message);
    }

    clear(): void
    {
        this.#messages = [];
    }
}
