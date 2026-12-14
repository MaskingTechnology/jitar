
import path from 'node:path';

import { InitManager } from '@jitar/init';

import type ArgumentProcessor from '../ArgumentProcessor';
import type Command from '../interfaces/Command';

const DEFAULT_LOCATION = './';

export default class InitApp implements Command
{
    readonly name = 'init';
    readonly description = 'Initializes a new Jitar project from a template.';
    readonly options =
    [
        { key: '--name', required: true, description: 'Project name used for creating the project folder' },
        { key: '--template', required: true, description: 'Template to use [react, vue, backend]' },
        { key: '--location', required: false, description: 'The root location of the project', defaultValue: DEFAULT_LOCATION }
    ];

    readonly #initManager: InitManager;

    constructor(initManager: InitManager = new InitManager())
    {
        this.#initManager = initManager;
    }

    async execute(args: ArgumentProcessor): Promise<void>
    {
        const projectName = args.getRequiredArgument('--name');
        const templateName = args.getRequiredArgument('--template');
        const rootPath = args.getOptionalArgument('--location', DEFAULT_LOCATION);

        this.#printStartupMessage(projectName, templateName);

        await this.#initManager.init(projectName, templateName, rootPath);

        this.#printNextSteps(projectName, rootPath);
    }

    #printStartupMessage(projectName: string, templateName: string): void
    {
        console.log(`Initializing project '${projectName}' with '${templateName}' template.`);
    }

    #printNextSteps(projectName: string, rootPath: string): void
    {
        // The project is created inside the root location, not in the current folder
        const projectPath = path.join(rootPath, projectName);

        console.log(`SUCCESS! Run the following commands to continue:\ncd ${projectPath}\nnpm install\nnpm run build\nnpm run standalone`);
    }
}
