
import { beforeEach, describe, expect, it } from 'vitest';

import { LogLevels } from '@jitar/logging';

import { ARGUMENT_PROCESSORS, CONFIGURATIONS, configurationManager, runtimeSettingsLoader, VALUES } from './fixtures';

beforeEach(() =>
{
    configurationManager.clear();
});

describe('utils/RuntimeSettingsLoader', () =>
{
    describe('.load(args)', () =>
    {
        it('should configure the environment and read the configuration files given as options', async () =>
        {
            await runtimeSettingsLoader.load(ARGUMENT_PROCESSORS.ASSIGNED_OPTIONS);

            expect(configurationManager.environmentConfigured).toBe(true);
            expect(configurationManager.environmentFile).toBe(VALUES.ENVIRONMENT_FILE);
            expect(configurationManager.runtimeConfigFile).toBe(VALUES.CONFIG_FILE);
        });

        it('should read the options given as the next argument', async () =>
        {
            const settings = await runtimeSettingsLoader.load(ARGUMENT_PROCESSORS.SPACED_OPTIONS);

            expect(configurationManager.environmentFile).toBe(VALUES.ENVIRONMENT_FILE);
            expect(configurationManager.runtimeConfigFile).toBe(VALUES.CONFIG_FILE);
            expect(settings.logLevel).toBe(LogLevels.DEBUG);
        });

        it('should return the runtime configuration and log level', async () =>
        {
            const settings = await runtimeSettingsLoader.load(ARGUMENT_PROCESSORS.ASSIGNED_OPTIONS);

            expect(settings.configuration).toBe(CONFIGURATIONS.RUNTIME);
            expect(settings.logLevel).toBe(LogLevels.DEBUG);
        });

        it('should leave the files and log level to their defaults when no options are given', async () =>
        {
            const settings = await runtimeSettingsLoader.load(ARGUMENT_PROCESSORS.NO_OPTIONS);

            expect(configurationManager.environmentConfigured).toBe(true);
            expect(configurationManager.environmentFile).toBeUndefined();
            expect(configurationManager.runtimeConfigFile).toBeUndefined();
            expect(settings.logLevel).toBeUndefined();
        });

        it('should throw before reading any file when the log level is invalid', async () =>
        {
            const promise = runtimeSettingsLoader.load(ARGUMENT_PROCESSORS.INVALID_LOG_LEVEL);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
            expect(configurationManager.environmentConfigured).toBe(false);
        });
    });
});
