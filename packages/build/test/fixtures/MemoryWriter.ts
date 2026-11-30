
import type { Writer } from '@jitar/logging';

// Records all log messages, so the tests can verify what is logged.
export default class MemoryWriter implements Writer
{
    #messages: string[] = [];

    get messages() { return this.#messages; }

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
