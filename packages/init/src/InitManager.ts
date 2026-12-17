
import { promises as fsp } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import InvalidName from './errors/InvalidName';
import ProjectAlreadyExists from './errors/ProjectAlreadyExists';
import UnknownTemplate from './errors/UnknownTemplate';

// The jitar package places the templates next to its bundle, so this only exists there
const DEFAULT_TEMPLATE_ROOT_PATH = fileURLToPath(new URL('./templates', import.meta.url));
const DEFAULT_PROJECT_ROOT_PATH = './';

// npm leaves some files out of a package, so the templates store them under another name
const FILE_RENAMES =
[
    { from: 'gitignore', to: '.gitignore' }
];

const CURRENT_FOLDER = '.';

// Names with only dots are refused, because they point to another folder
const NAME_REGEX = /^(?!\.+$)[a-zA-Z0-9.\-_]+$/;

export default class InitManager
{
    readonly #templateRootPath: string;

    constructor(templateRootPath: string = DEFAULT_TEMPLATE_ROOT_PATH)
    {
        this.#templateRootPath = templateRootPath;
    }

    async init(projectName: string, templateName: string, rootPath: string = DEFAULT_PROJECT_ROOT_PATH): Promise<void>
    {
        // Allows creating a project in the root location itself
        if (projectName !== CURRENT_FOLDER)
        {
            this.#validateName(projectName, 'project');
        }

        this.#validateName(templateName, 'template');

        const templateNames = await this.#getTemplateNames();

        if (templateNames.includes(templateName) === false)
        {
            throw new UnknownTemplate(templateName, templateNames);
        }

        const projectLocation = path.join(path.resolve(rootPath), projectName);
        const projectExists = await this.#hasFiles(projectLocation);

        if (projectExists === true)
        {
            throw new ProjectAlreadyExists(projectLocation);
        }

        await this.#copyTemplate(templateName, projectLocation);
    }

    #validateName(name: string, type: string): void
    {
        if (NAME_REGEX.test(name) === false)
        {
            throw new InvalidName(name, type);
        }
    }

    async #getTemplateNames(): Promise<string[]>
    {
        const entries = await fsp.readdir(this.#templateRootPath, { withFileTypes: true });

        return entries
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name)
            .sort();
    }

    async #hasFiles(location: string): Promise<boolean>
    {
        try
        {
            const filenames = await fsp.readdir(location);

            return filenames.length > 0;
        }
        catch (error: unknown)
        {
            if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
            {
                return false;
            }

            throw error;
        }
    }

    async #copyTemplate(templateName: string, projectLocation: string): Promise<void>
    {
        const templateLocation = path.join(this.#templateRootPath, templateName);

        await fsp.cp(templateLocation, projectLocation, { recursive: true });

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
