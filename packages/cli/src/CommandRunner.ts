
import type ArgumentProcessor from './ArgumentProcessor';
import type Command from './interfaces/Command';

import BuildApp from './commands/BuildApp';
import InitApp from './commands/InitApp';
import ShowAbout from './commands/ShowAbout';
import ShowHelp from './commands/ShowHelp';
import ShowVersion from './commands/ShowVersion';
import StartServer from './commands/StartServer';

import CommandNotFound from './errors/CommandNotFound';

export default class CommandRunner
{
    readonly #commands = new Set<Command>();

    constructor(versionNumber: string)
    {
        this.#commands.add(new ShowHelp(this.#commands));
        this.#commands.add(new ShowAbout());
        this.#commands.add(new ShowVersion(versionNumber));
        this.#commands.add(new InitApp());
        this.#commands.add(new BuildApp());
        this.#commands.add(new StartServer());
    }

    async run(name: string, args: ArgumentProcessor): Promise<void>
    {
        for (const command of this.#commands)
        {
            if (command.name === name)
            {
                return command.execute(args);
            }
        }

        throw new CommandNotFound(name);
    }
}
