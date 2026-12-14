
import ArgumentProcessor from './ArgumentProcessor';
import CommandRunner from './CommandRunner';

export default class Cli
{
    readonly #argumentProcessor: ArgumentProcessor;
    readonly #commandRunner: CommandRunner;

    constructor(args: string[] = process.argv, commandRunner: CommandRunner = new CommandRunner())
    {
        this.#argumentProcessor = new ArgumentProcessor(args);
        this.#commandRunner = commandRunner;
    }

    async start(): Promise<void>
    {
        const commandName = this.#argumentProcessor.getCommand() ?? 'help';

        return this.#commandRunner.run(commandName, this.#argumentProcessor);
    }
}
