
import type { Validator } from '@jitar/validation';

import { ConfigurationFileNotFound, type ConfigurationReader } from '../utils';

import ServiceConfiguration, { validationScheme } from './definitions/ServiceConfiguration';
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
        const fileExists = await this.#reader.exists(filename);

        // A service has no default values, so the file is always required.
        if (fileExists === false)
        {
            throw new ConfigurationFileNotFound(filename);
        }

        const content = await this.#reader.read(filename);
        const validation = this.#validator.validate(content, validationScheme);

        if (validation.valid === false)
        {
            throw new ServiceConfigurationInvalid(filename, validation);
        }

        const configuration = content as Omit<ServiceConfiguration, 'meta'>;

        return {
            ...configuration,
            meta:
            {
                root: this.#reader.getRootPath(),
                configFile: filename
            }
        };
    }
}
