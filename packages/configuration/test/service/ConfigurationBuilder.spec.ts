
import { describe, expect, it } from 'vitest';

import { ServiceConfigurationInvalid } from '../../src/service';
import { ConfigurationFileNotFound } from '../../src/utils';

import { configurationBuilder, CONFIGURATIONS, FILENAMES, VALIDATION_RESULTS } from './fixtures';

describe('service/ConfigurationBuilder', () =>
{
    describe('.build(filename)', () =>
    {
        it('should build a configuration with all service types', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.FULL);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.FULL);
        });

        it('should build a configuration with only the required fields', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.MINIMAL);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.MINIMAL);
        });

        it('should throw ConfigurationFileNotFound when the configuration file does not exist', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.MISSING);

            await expect(promise).rejects.toEqual(new ConfigurationFileNotFound(FILENAMES.MISSING));
        });

        it('should throw ServiceConfigurationInvalid when the configuration is invalid', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.INVALID);

            await expect(promise).rejects.toEqual(new ServiceConfigurationInvalid(FILENAMES.INVALID, VALIDATION_RESULTS.INVALID));
        });
    });
});
