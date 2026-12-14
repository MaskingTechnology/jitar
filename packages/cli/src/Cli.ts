
import ArgumentProcessor from './ArgumentProcessor';
import CommandRunner from './CommandRunner';
import CommandAliases from './definitions/CommandAliases';

const DEFAULT_COMMAND = 'help';

export default class Cli
{
    readonly #argumentProcessor: ArgumentProcessor;
    readonly #commandRunner: CommandRunner;

    constructor(versionNumber: string, args: string[] = process.argv)
    {
        this.#argumentProcessor = new ArgumentProcessor(args);
        this.#commandRunner = new CommandRunner(versionNumber);
    }

    async start(): Promise<void>
    {
        const commandName = this.#resolveCommandName(this.#argumentProcessor.getCommand());

        return this.#commandRunner.run(commandName, this.#argumentProcessor);
    }

    #resolveCommandName(name: string | undefined): string
    {
        if (name === undefined)
        {
            return DEFAULT_COMMAND;
        }

        return CommandAliases.get(name) ?? name;
    }
}
