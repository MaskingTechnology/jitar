
import type { FileManager } from '@jitar/sourcing';

import EnvironmentVariableNotSet from './errors/EnvironmentVariableNotSet';
import InvalidConfigurationContent from './errors/InvalidConfigurationContent';
import InvalidConfigurationFile from './errors/InvalidConfigurationFile';

const ENVIRONMENT_VARIABLE_REGEX = /\${([^}]*)}/g;

export default class ConfigurationReader
{
    readonly #fileManager: FileManager;

    constructor(fileManager: FileManager)
    {
        this.#fileManager = fileManager;
    }

    getRootPath(): string
    {
        return this.#fileManager.getAbsolutePath('.');
    }

    exists(filename: string): Promise<boolean>
    {
        return this.#fileManager.exists(filename);
    }

    async read(filename: string): Promise<Record<string, unknown>>
    {
        const fileExists = await this.exists(filename);

        if (fileExists === false)
        {
            return {};
        }

        const file = await this.#fileManager.read(filename);

        if (file.type.includes('json') === false)
        {
            throw new InvalidConfigurationFile(filename);
        }

        const content = file.content.toString();
        const configuration = this.#replaceEnvironmentVariables(content, filename);

        return this.#parseJson(configuration, filename);
    }

    #replaceEnvironmentVariables(content: string, filename: string): string
    {
        return content.replace(ENVIRONMENT_VARIABLE_REGEX, (match, key: string) =>
        {
            const value = process.env[key];

            if (value === undefined)
            {
                throw new EnvironmentVariableNotSet(key, filename);
            }

            return this.#escapeJsonString(value);
        });
    }

    // The values are placed in the raw JSON text, so characters like
    // quotes and backslashes must be escaped to keep the JSON valid.
    #escapeJsonString(value: string): string
    {
        return JSON.stringify(value).slice(1, -1);
    }

    #parseJson(configuration: string, filename: string): Record<string, unknown>
    {
        try
        {
            return JSON.parse(configuration);
        }
        catch (error)
        {
            throw new InvalidConfigurationContent(filename, error);
        }
    }
}
