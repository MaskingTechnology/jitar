
import type { RuntimeConfiguration } from '@jitar/configuration';
import { Logger, type LogLevel } from '@jitar/logging';

import { ApplicationReader } from './source';
import { ApplicationBuilder } from './target';

import BuildFailed from './errors/BuildFailed';

import ProjectFileManager from './ProjectFileManager';

export default class BuildManager
{
    readonly #applicationReader: ApplicationReader;
    readonly #applicationBuilder: ApplicationBuilder;

    constructor(configuration: RuntimeConfiguration, logLevel?: LogLevel)
    {
        const logger = new Logger(logLevel);
        const fileManager = ProjectFileManager.fromConfiguration(configuration);

        this.#applicationReader = new ApplicationReader(fileManager);
        this.#applicationBuilder = new ApplicationBuilder(fileManager, logger);
    }

    async build(): Promise<void>
    {
        try
        {
            const application = await this.#applicationReader.read();

            await this.#applicationBuilder.build(application);
        }
        catch (error: unknown)
        {
            throw new BuildFailed(error);
        }
    }
}
