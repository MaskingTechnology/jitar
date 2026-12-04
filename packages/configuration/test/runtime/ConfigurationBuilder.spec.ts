
import { describe, expect, it } from 'vitest';

import { RuntimeConfigurationInvalid } from '../../src/runtime';
import { ConfigurationFileNotFound } from '../../src/utils';

import { configurationBuilder, CONFIGURATIONS, emptyConfigurationBuilder, FILENAMES, VALIDATION_RESULTS } from './fixtures';

describe('runtime/ConfigurationBuilder', () =>
{
    describe('.build(filename)', () =>
    {
        it('should read the default file and apply defaults for missing values when no filename is given', async () =>
        {
            const promise = configurationBuilder.build();

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.DEFAULT);
        });

        it('should keep all values from the configuration file', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.CUSTOM);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.CUSTOM);
        });

        it('should apply the default ignore list when the build group has none', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.EMPTY_BUILD);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.EMPTY_BUILD);
        });

        it('should apply all default values when no filename is given and the default file does not exist', async () =>
        {
            const promise = emptyConfigurationBuilder.build();

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.MISSING);
        });

        it('should throw ConfigurationFileNotFound when the given configuration file does not exist', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.MISSING);

            await expect(promise).rejects.toEqual(new ConfigurationFileNotFound(FILENAMES.MISSING));
        });

        it('should throw RuntimeConfigurationInvalid when the configuration is invalid', async () =>
        {
            const promise = configurationBuilder.build(FILENAMES.INVALID);

            await expect(promise).rejects.toEqual(new RuntimeConfigurationInvalid(FILENAMES.INVALID, VALIDATION_RESULTS.INVALID));
        });
    });
});
