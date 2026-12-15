
import { promises as fsp } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import InvalidName from './errors/InvalidName';
import UnknownTemplate from './errors/UnknownTemplate';

const TEMPLATES_LOCATION = 'templates';
const DEFAULT_PROJECT_ROOT_PATH = './';

// npm leaves some files out of a package, so the templates store them under another name
const FILE_RENAMES =
[
    { from: 'gitignore', to: '.gitignore' }
];

const NAME_REGEX = /^[a-zA-Z0-9.\-_]+$/;

export default class InitManager
{
    readonly #templateRootPath: string;

    constructor()
    {
        this.#templateRootPath = this.#createTemplateRootPath();
    }

    async init(projectName: string, templateName: string, rootPath: string = DEFAULT_PROJECT_ROOT_PATH): Promise<void>
    {
        this.#validateName(projectName, 'project');
        this.#validateName(templateName, 'template');

        const templateVerified = await this.#verifyTemplateName(templateName);

        if (templateVerified === false)
        {
            throw new UnknownTemplate(templateName);
        }

        await this.#copyTemplate(projectName, templateName, rootPath);
    }

    #createTemplateRootPath(): string
    {
        const runtimePath = path.dirname(fileURLToPath(import.meta.url));

        return path.join(runtimePath, TEMPLATES_LOCATION);
    }

    #validateName(name: string, type: string): void
    {
        if (NAME_REGEX.test(name) === false)
        {
            throw new InvalidName(name, type);
        }
    }

    async #verifyTemplateName(templateName: string): Promise<boolean>
    {
        try
        {
            const location = path.join(this.#templateRootPath, templateName);

            const stat = await fsp.stat(location);

            return stat.isDirectory();
        }
        catch
        {
            return false;
        }
    }

    async #copyTemplate(projectName: string, templateName: string, rootPath: string): Promise<void>
    {
        const templateLocation = path.join(this.#templateRootPath, templateName);
        const projectLocation = path.join(path.resolve(rootPath), projectName);

        await fsp.cp(templateLocation, projectLocation, { recursive: true, force: true });

        await this.#renameFiles(templateLocation, projectLocation);
    }

    async #renameFiles(templateLocation: string, projectLocation: string): Promise<void>
    {
        const templateFilenames = await fsp.readdir(templateLocation);
        const fileRenames = FILE_RENAMES.filter(({ from }) => templateFilenames.includes(from));

        await Promise.all(fileRenames.map(({ from, to }) => this.#renameFile(projectLocation, from, to)));
    }

    #renameFile(location: string, from: string, to: string): Promise<void>
    {
        return fsp.rename(path.join(location, from), path.join(location, to));
    }
}
