
import type { Validator } from '@jitar/validation';

import type { ConfigurationReader } from '../utils';

import RuntimeConfiguration, { DefaultValues, validationScheme } from './definitions/RuntimeConfiguration';
import RuntimeConfigurationInvalid from './errors/RuntimeConfigurationInvalid';

export default class ConfigurationBuilder
{
    readonly #reader: ConfigurationReader;
    readonly #validator: Validator;

    constructor(reader: ConfigurationReader, validator: Validator)
    {
        this.#reader = reader;
        this.#validator = validator;
    }

    async build(filename: string = DefaultValues.FILENAME): Promise<RuntimeConfiguration>
    {
        const content = await this.#reader.read(filename);
        const validation = this.#validator.validate(content, validationScheme);

        if (validation.valid === false)
        {
            throw new RuntimeConfigurationInvalid(filename, validation);
        }

        const configuration = content as Partial<RuntimeConfiguration>;

        return {
            source: configuration.source ?? DefaultValues.SOURCE,
            target: configuration.target ?? DefaultValues.TARGET,
            segments: configuration.segments ?? DefaultValues.SEGMENTS,
            resources: configuration.resources ?? DefaultValues.RESOURCES,
            build:
            {
                ignore: configuration.build?.ignore ?? [...DefaultValues.BUILD_IGNORE]
            },
            meta:
            {
                root: this.#reader.getRootPath(),
                configFile: filename
            }
        };
    }
}
