
import type { Validator } from '@jitar/validation';

import { ConfigurationFileNotFound, type ConfigurationReader } from '../utils';

import type RuntimeConfiguration from './definitions/RuntimeConfiguration';
import { DefaultValues, validationScheme } from './definitions/RuntimeConfiguration';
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

    async build(filename?: string): Promise<RuntimeConfiguration>
    {
        const isDefault = filename === undefined;
        const configFile = filename ?? DefaultValues.FILENAME;

        const content = await this.#read(configFile, isDefault);

        this.#assertValid(content, configFile);

        return this.#createConfiguration(content, configFile);
    }

    async #read(filename: string, isDefault: boolean): Promise<Record<string, unknown>>
    {
        const fileExists = await this.#reader.exists(filename);

        if (fileExists)
        {
            return this.#reader.read(filename);
        }

        // A missing default file results in all default values,
        // but a given file is expected to exist.
        if (isDefault === false)
        {
            throw new ConfigurationFileNotFound(filename);
        }

        return {};
    }

    #assertValid(content: Record<string, unknown>, configFile: string): void
    {
        const validation = this.#validator.validate(content, validationScheme);

        if (validation.valid === false)
        {
            throw new RuntimeConfigurationInvalid(configFile, validation);
        }
    }

    #createConfiguration(configuration: Partial<RuntimeConfiguration>, configFile: string): RuntimeConfiguration
    {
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
                configFile
            }
        };
    }
}
