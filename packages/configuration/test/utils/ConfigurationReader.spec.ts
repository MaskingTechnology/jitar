
import { describe, expect, it, vi } from 'vitest';

import { EnvironmentVariableNotSet, InvalidConfigurationContent, InvalidConfigurationFile } from '../../src/utils';

import { configurationReader, CONFIGURATIONS, ENVIRONMENTS, FILENAMES } from './fixtures';

describe('utils/ConfigurationReader', () =>
{
    describe('.getRootPath()', () =>
    {
        it('should return the absolute root path of the file manager', () =>
        {
            const rootPath = configurationReader.getRootPath();

            expect(rootPath).toBe('.');
        });
    });

    describe('.read(filename)', () =>
    {
        it('should return an empty configuration when the file does not exist', async () =>
        {
            const promise = configurationReader.read(FILENAMES.NON_EXISTING);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.EMPTY);
        });

        it('should read a json configuration file', async () =>
        {
            const promise = configurationReader.read(FILENAMES.JSON);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.JSON);
        });

        it('should replace environment variables with their values', async () =>
        {
            vi.stubEnv(ENVIRONMENTS.HOST.KEY, ENVIRONMENTS.HOST.VALUE);
            vi.stubEnv(ENVIRONMENTS.PORT.KEY, ENVIRONMENTS.PORT.VALUE);

            const promise = configurationReader.read(FILENAMES.ENV_SET);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.ENV_SET_OUTPUT);

            vi.unstubAllEnvs();
        });

        it('should throw EnvironmentVariableNotSet when an environment variable is not set', async () =>
        {
            vi.stubEnv(ENVIRONMENTS.MISSING.KEY, undefined);

            const promise = configurationReader.read(FILENAMES.ENV_MISSING);

            await expect(promise).rejects.toEqual(new EnvironmentVariableNotSet(ENVIRONMENTS.MISSING.KEY, FILENAMES.ENV_MISSING));

            vi.unstubAllEnvs();
        });

        it('should keep special json characters in environment variable values', async () =>
        {
            vi.stubEnv(ENVIRONMENTS.BACKSLASH.KEY, ENVIRONMENTS.BACKSLASH.VALUE);
            vi.stubEnv(ENVIRONMENTS.QUOTE.KEY, ENVIRONMENTS.QUOTE.VALUE);

            const promise = configurationReader.read(FILENAMES.ENV_SPECIAL);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.ENV_SPECIAL_OUTPUT);

            vi.unstubAllEnvs();
        });

        it('should throw InvalidConfigurationFile when the file is not json', async () =>
        {
            const promise = configurationReader.read(FILENAMES.NON_JSON);

            await expect(promise).rejects.toEqual(new InvalidConfigurationFile(FILENAMES.NON_JSON));
        });

        it('should throw InvalidConfigurationContent when the file contains malformed json', async () =>
        {
            const promise = configurationReader.read(FILENAMES.MALFORMED_JSON);

            // The JSON parse message is engine specific, so only the type of the cause is checked.
            await expect(promise).rejects.toThrow(new InvalidConfigurationContent(FILENAMES.MALFORMED_JSON, undefined));
            await expect(promise).rejects.toHaveProperty('cause', expect.any(SyntaxError));
        });
    });
});
