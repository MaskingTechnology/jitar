
import type { Writer } from '@jitar/logging';

// Records every written log message.
export class MemoryWriter implements Writer
{
    #messages: string[] = [];

    get messages(): string[]
    {
        return this.#messages;
    }

    log(message: string): void
    {
        this.#messages.push(message);
    }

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

export const WRITERS =
{
    MEMORY: new MemoryWriter()
};
