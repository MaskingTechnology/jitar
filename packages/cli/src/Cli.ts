
import ArgumentProcessor from './ArgumentProcessor';
import CommandRunner from './CommandRunner';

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
        const commandName = this.#argumentProcessor.getCommand() ?? 'help';

        return this.#commandRunner.run(commandName, this.#argumentProcessor);
    }
}
