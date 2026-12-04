
import type { Writer } from '../../src';

class MemoryWriter implements Writer
{
    #messages: string[] = [];
    #lastMethod: string | undefined;

    get messages(): string[]
    {
        return this.#messages;
    }

    get lastMessage(): string | undefined
    {
        return this.#messages[this.#messages.length - 1];
    }

    get lastMethod(): string | undefined
    {
        return this.#lastMethod;
    }

    log(message: string): void
    {
        this.#write('log', message);
    }

    debug(message: string): void
    {
        this.#write('debug', message);
    }

    info(message: string): void
    {
        this.#write('info', message);
    }

    warn(message: string): void
    {
        this.#write('warn', message);
    }

    error(message: string): void
    {
        this.#write('error', message);
    }

    clear(): void
    {
        this.#messages = [];
        this.#lastMethod = undefined;
    }

    #write(method: string, message: string): void
    {
        this.#messages.push(message);
        this.#lastMethod = method;
    }
}

export const writer = new MemoryWriter();
