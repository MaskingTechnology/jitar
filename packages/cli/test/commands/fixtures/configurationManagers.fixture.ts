
import { LocalConfigurationManager, type RuntimeConfiguration, type ServiceConfiguration } from '@jitar/configuration';

import { CONFIGURATIONS } from './configurations.fixture';
import { VALUES } from './values.fixture';

// Returns fixed configurations and records the files it was asked for, without reading them
export class MemoryConfigurationManager extends LocalConfigurationManager
{
    readonly #serviceConfigurations: Map<string, ServiceConfiguration>;

    #environmentFile?: string;
    #runtimeConfigFile?: string;
    #serviceConfigFile?: string;

    constructor(serviceConfigurations: Map<string, ServiceConfiguration>)
    {
        super();

        this.#serviceConfigurations = serviceConfigurations;
    }

    get environmentFile() { return this.#environmentFile; }

    get runtimeConfigFile() { return this.#runtimeConfigFile; }

    get serviceConfigFile() { return this.#serviceConfigFile; }

    async configureEnvironment(filename?: string): Promise<void>
    {
        this.#environmentFile = filename;
    }

    async getRuntimeConfiguration(filename?: string): Promise<RuntimeConfiguration>
    {
        this.#runtimeConfigFile = filename;

        return CONFIGURATIONS.RUNTIME;
    }

    async getServiceConfiguration(filename: string): Promise<ServiceConfiguration>
    {
        this.#serviceConfigFile = filename;

        const configuration = this.#serviceConfigurations.get(filename);

        if (configuration === undefined)
        {
            throw new Error(`Unknown service configuration '${filename}'`);
        }

        return configuration;
    }
}

const serviceConfigurations = new Map<string, ServiceConfiguration>(
[
    [VALUES.HTTP_SERVICE_FILE, CONFIGURATIONS.HTTP_SERVICE],
    [VALUES.DEFAULT_SERVICE_FILE, CONFIGURATIONS.DEFAULT_SERVICE]
]);

export const configurationManager = new MemoryConfigurationManager(serviceConfigurations);
