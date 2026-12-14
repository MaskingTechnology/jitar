
import type ArgumentProcessor from '../ArgumentProcessor';
import type Command from '../interfaces/Command';

export default class ShowVersion implements Command
{
    readonly name = 'version';
    readonly description = 'Shows the installed version of Jitar.';
    readonly options = [];

    readonly #versionNumber: string;

    // The jitar package passes its own version, because only it knows where its package.json is
    constructor(versionNumber: string)
    {
        this.#versionNumber = versionNumber;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async execute(args: ArgumentProcessor): Promise<void>
    {
        console.log(`v${this.#versionNumber}`);
    }
}
