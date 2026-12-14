
import { BuildManager } from '@jitar/build';
import type { RuntimeConfiguration } from '@jitar/configuration';
import type { LogLevel } from '@jitar/logging';

// Records the last build it should run, without reading or writing the application
export class MemoryBuildManager extends BuildManager
{
    #configuration?: RuntimeConfiguration;
    #logLevel?: LogLevel;

    get configuration() { return this.#configuration; }

    get logLevel() { return this.#logLevel; }

    async build(configuration: RuntimeConfiguration, logLevel?: LogLevel): Promise<void>
    {
        this.#configuration = configuration;
        this.#logLevel = logLevel;
    }
}

export const buildManager = new MemoryBuildManager();
