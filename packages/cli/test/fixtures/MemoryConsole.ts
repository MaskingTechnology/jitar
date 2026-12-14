
export default class MemoryConsole
{
    #messages: string[] = [];

    get messages(): string[]
    {
        return [...this.#messages];
    }

    get lastMessage(): string | undefined
    {
        return this.#messages.at(-1);
    }

    log(...messages: unknown[]): void
    {
        this.#messages.push(messages.join(' '));
    }

    clear(): void
    {
        this.#messages = [];
    }
}
