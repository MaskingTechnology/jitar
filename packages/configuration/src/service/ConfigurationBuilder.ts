
import type { Validator } from '@jitar/validation';

import type { ConfigurationReader } from '../utils';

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
