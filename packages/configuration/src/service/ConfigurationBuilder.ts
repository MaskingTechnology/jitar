
import type { Validator } from '@jitar/validation';

import { ConfigurationFileNotFound, type ConfigurationReader } from '../utils';

import type ServiceConfiguration from './definitions/ServiceConfiguration';
import { validationScheme } from './definitions/ServiceConfiguration';
import ServiceConfigurationInvalid from './errors/ServiceConfigurationInvalid';

export default class ConfigurationBuilder
{
    readonly #reader: ConfigurationReader;
    readonly #validator: Validator;

    constructor(reader: ConfigurationReader, validator: Validator)
    {
        this.#reader = reader;
        this.#validator = validator;
    }

    async build(filename: string): Promise<ServiceConfiguration>
    {
        // A service has no default values, so the file is always required.
        await this.#assertExists(filename);

        const content = await this.#reader.read(filename);

        this.#assertValid(content, filename);

        const configuration = content as Omit<ServiceConfiguration, 'meta'>;

        return this.#createConfiguration(configuration, filename);
    }

    async #assertExists(filename: string): Promise<void>
    {
        const fileExists = await this.#reader.exists(filename);

        if (fileExists === false)
        {
            throw new ConfigurationFileNotFound(filename);
        }
    }

    #assertValid(content: Record<string, unknown>, filename: string): void
    {
        const validation = this.#validator.validate(content, validationScheme);

        if (validation.valid === false)
        {
            throw new ServiceConfigurationInvalid(filename, validation);
        }
    }

    #createConfiguration(configuration: Omit<ServiceConfiguration, 'meta'>, configFile: string): ServiceConfiguration
    {
        return {
            ...configuration,
            meta:
            {
                root: this.#reader.getRootPath(),
                configFile
            }
        };
    }
}
