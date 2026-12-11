
import type Command from '../../../src/Command';
import type Option from '../../../src/Option';

export default class DummyCommand implements Command
{
    readonly name: string;
    readonly description: string;
    readonly options: Option[];

    constructor(name: string, description: string, options: Option[] = [])
    {
        this.name = name;
        this.description = description;
        this.options = options;
    }

    async execute(): Promise<void>
    {
        // Does nothing, only used for describing a command
    }
}
