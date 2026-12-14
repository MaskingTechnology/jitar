
import type { RuntimeConfiguration } from '@jitar/configuration';
import { Logger, type LogLevel } from '@jitar/logging';

import { ApplicationReader } from './source';
import { ApplicationBuilder } from './target';

import BuildFailed from './errors/BuildFailed';

import ProjectFileManager from './ProjectFileManager';

export default class BuildManager
{
    async build(configuration: RuntimeConfiguration, logLevel?: LogLevel): Promise<void>
    {
        const logger = new Logger(logLevel);
        const fileManager = ProjectFileManager.fromConfiguration(configuration);

        const applicationReader = new ApplicationReader(fileManager);
        const applicationBuilder = new ApplicationBuilder(fileManager, logger);

        try
        {
            const application = await applicationReader.read();

            await applicationBuilder.build(application);
        }
        catch (error: unknown)
        {
            throw new BuildFailed(error);
        }
    }
}
