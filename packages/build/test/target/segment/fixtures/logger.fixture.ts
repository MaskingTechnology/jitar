
import { Logger, LogLevels, type Writer } from '@jitar/logging';

class MemoryWriter implements Writer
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

export const writer = new MemoryWriter();

export const logger = new Logger(LogLevels.INFO, writer);
