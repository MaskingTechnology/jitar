
import MissingArgument from './errors/MissingArgument';

const COMMAND_INDEX = 2;
const SEPARATOR = '=';
const OPTION_PREFIX = '--';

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

    // Only the arguments starting with '--' are options; plain arguments (like `help build`) are not
    getOptionKeys(): string[]
    {
        return [...this.#args.keys()].filter(key => this.isOptionKey(key));
    }

    isOptionKey(key: string): boolean
    {
        return key.startsWith(OPTION_PREFIX);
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

    getOptionalArgument(name: string): string | undefined;
    getOptionalArgument(name: string, defaultValue: string): string;
    getOptionalArgument(name: string, defaultValue?: string): string | undefined
    {
        return this.#args.get(name) ?? defaultValue;
    }

    #parseArguments(args: string[]): Map<string, string | undefined>
    {
        // Supports `--key', '--key=value' and '--key value'
        
        const commandArgs = args.slice(COMMAND_INDEX + 1);

        const map = new Map<string, string | undefined>();

        for (let index = 0; index < commandArgs.length; index++)
        {
            const [key, value] = this.#splitArgument(commandArgs[index]);
            const nextArg = commandArgs[index + 1];

            if (value === undefined && this.#takesNextArgument(key, nextArg))
            {
                map.set(key.trim(), nextArg.trim());

                // The next argument is the value of this option, so it is not a key itself
                index++;

                continue;
            }

            map.set(key.trim(), value?.trim());
        }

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

    #takesNextArgument(key: string, nextArg: string | undefined): nextArg is string
    {
        if (key.trim().startsWith(OPTION_PREFIX) === false || nextArg === undefined)
        {
            return false;
        }

        return nextArg.trim().startsWith(OPTION_PREFIX) === false;
    }
}
