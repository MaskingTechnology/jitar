
import MissingArgument from './errors/MissingArgument';

const COMMAND_INDEX = 2;
const SEPARATOR = '=';

export default class ArgumentProcessor
{
    readonly #command: string | undefined;
    readonly #args: Map<string, string | undefined>;

    constructor(args: string[])
    {
        this.#command = args[COMMAND_INDEX];
        this.#args = this.#parseArguments(args);
    }

    getCommand(): string | undefined
    {
        return this.#command;
    }

    containsKey(key: string): boolean
    {
        return this.#args.has(key);
    }

    getRequiredArgument(name: string): string
    {
        const value = this.#args.get(name);

        if (value === undefined)
        {
            throw new MissingArgument(name);
        }

        return value;
    }

    getOptionalArgument<T>(name: string, defaultValue: T): T
    {
        return this.#args.get(name) as T ?? defaultValue;
    }

    #parseArguments(args: string[]): Map<string, string | undefined>
    {
        const commandArgs = args.slice(COMMAND_INDEX + 1);

        const map = new Map<string, string | undefined>();

        commandArgs.forEach((arg) =>
        {
            const [key, value] = this.#splitArgument(arg);

            map.set(key.trim(), value?.trim());
        });

        return map;
    }

    #splitArgument(arg: string): [string, string | undefined]
    {
        // Only the first separator counts, so values may contain the separator themselves
        const separatorIndex = arg.indexOf(SEPARATOR);

        if (separatorIndex === -1)
        {
            return [arg, undefined];
        }

        const key = arg.slice(0, separatorIndex);
        const value = arg.slice(separatorIndex + SEPARATOR.length);

        return [key, value];
    }
}
