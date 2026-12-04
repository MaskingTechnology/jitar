
import dotenv from 'dotenv';

import type { FileManager } from '@jitar/sourcing';

import EnvironmentFileNotFound from './errors/EnvironmentFileNotFound';

export default class Configurator
{
    readonly #fileManager: FileManager;

    constructor(fileManager: FileManager)
    {
        this.#fileManager = fileManager;
    }

    async configure(filename?: string): Promise<void>
    {
        if (filename === undefined)
        {
            return;
        }

        await this.#assertExists(filename);

        const path = this.#fileManager.getAbsolutePath(filename);

        dotenv.config({ path, quiet: true });
    }

    async #assertExists(filename: string): Promise<void>
    {
        const fileExists = await this.#fileManager.exists(filename);

        if (fileExists === false)
        {
            throw new EnvironmentFileNotFound(filename);
        }
    }
}
