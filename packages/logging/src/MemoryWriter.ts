
import type Writer from './interfaces/Writer';

// Keeps every written message in memory, so tests can verify what is logged
export default class MemoryWriter implements Writer
{
    #messages: string[] = [];
    #lastMethod: string | undefined;

    get messages(): string[]
    {
        return [...this.#messages];
    }

    get lastMessage(): string | undefined
    {
        return this.#messages.at(-1);
    }

    get lastMethod(): string | undefined
    {
        return this.#lastMethod;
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
