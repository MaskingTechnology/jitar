
import LogLevels, { type LogLevel } from './definitions/LogLevels';
import type Writer from './interfaces/Writer';

export default class Logger
{
    readonly #logLevel: LogLevel;
    readonly #writer: Writer;

    constructor(logLevel: LogLevel = LogLevels.INFO, writer: Writer = console)
    {
        this.#logLevel = logLevel;
        this.#writer = writer;
    }

    debug(...message: unknown[]): void
    {
        if (this.#logLevel > LogLevels.DEBUG)
        {
            return;
        }

        const messageString = this.#createMessage('DEBUG', message);

        this.#writer.debug(messageString);
    }

    info(...message: unknown[]): void
    {
        if (this.#logLevel > LogLevels.INFO)
        {
            return;
        }

        const messageString = this.#createMessage('INFO', message);

        this.#writer.info(messageString);
    }

    warn(...message: unknown[]): void
    {
        if (this.#logLevel > LogLevels.WARN)
        {
            return;
        }

        const messageString = this.#createMessage('WARN', message);

        this.#writer.warn(messageString);
    }

    error(...message: unknown[]): void
    {
        if (this.#logLevel > LogLevels.ERROR)
        {
            return;
        }

        const messageString = this.#createMessage('ERROR', message);

        this.#writer.error(messageString);
    }

    fatal(...message: unknown[]): void
    {
        const messageString = this.#createMessage('FATAL', message);

        this.#writer.error(messageString);
    }

    #createMessage(logLevel: string, messages: unknown[]): string
    {
        const moment = new Date().toISOString();
        const message = messages.map(value => this.#interpretValue(value)).join(' ');

        return `[${moment}][${logLevel}] ${message}`;
    }

    #interpretValue(value: unknown, level = 0, ancestors: unknown[] = []): string
    {
        const prefix = this.#indent(level);
        const result = this.#formatValue(value, level, ancestors);

        return `${prefix}${result}`;
    }

    #formatValue(value: unknown, level: number, ancestors: unknown[]): string
    {
        // Values like a Map with an object key, a throwing getter or toJSON can make formatting fail
        try
        {
            switch (typeof value)
            {
                case 'string': return value;
                case 'object': return this.#interpretObject(value, level + 1, ancestors);
                case 'function': return 'function';
                default: return String(value);
            }
        }
        catch
        {
            return '[Unformattable]';
        }
    }

    #interpretObject(object: unknown, level: number, ancestors: unknown[]): string
    {
        if (object === null)
        {
            return 'null';
        }

        if (ancestors.includes(object))
        {
            return '[Circular]';
        }

        const objectAncestors = [...ancestors, object];

        if (Array.isArray(object))
        {
            const items = object.map(value => this.#interpretValue(value, level, objectAncestors)).join(',\n');

            const postfix = this.#indent(level - 1);

            return `[\n${items}\n${postfix}]`;
        }

        if (object instanceof Error)
        {
            const causeValue = object.cause !== undefined
                ? this.#interpretValue(object.cause, level + 1, objectAncestors)
                : undefined;

            const cause = causeValue !== undefined ? `\n=>${causeValue}` : '';

            const description = object.message !== ''
                ? `${object.name}: ${object.message}`
                : object.name;

            return `${description}${cause}`;
        }

        return JSON.stringify(object, this.#createReplacer(ancestors));
    }

    #createReplacer(enclosingAncestors: unknown[]): (this: unknown, key: string, value: unknown) => unknown
    {
        const ancestors: unknown[] = [];
        const convertObject = (object: object): unknown => this.#convertObject(object);

        // A function expression is required here, because JSON.stringify provides the parent object through 'this'
        return function (this: unknown, key: string, value: unknown): unknown
        {
            if (typeof value === 'bigint')
            {
                return value.toString();
            }

            if (typeof value !== 'object' || value === null)
            {
                return value;
            }

            while (ancestors.length > 0 && ancestors.at(-1) !== this)
            {
                ancestors.pop();
            }

            if (enclosingAncestors.includes(value) || ancestors.includes(value))
            {
                return '[Circular]';
            }

            const converted = convertObject(value);

            // The converted value becomes the parent ('this') of its children, so it must be on the chain as well
            ancestors.push(value, converted);

            return converted;
        };
    }

    #convertObject(object: object): unknown
    {
        if (object instanceof Error)
        {
            return object.message;
        }

        if (object instanceof Map)
        {
            return Object.fromEntries(object);
        }

        if (object instanceof Set)
        {
            return [...object];
        }

        return object;
    }

    #indent(level: number): string
    {
        return '  '.repeat(level);
    }
}
