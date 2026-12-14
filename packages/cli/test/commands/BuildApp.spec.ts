
import { describe, expect, it } from 'vitest';

import { LogLevels } from '@jitar/logging';

import { ARGUMENT_PROCESSORS, buildManager, COMMANDS, CONFIGURATIONS, configurationManager, VALUES } from './fixtures';

const buildApp = COMMANDS.BUILD_APP;

describe('commands/BuildApp', () =>
{
    // Building an application is tested in the build package. The managers are replaced
    // with memory versions here, so only what the command passes on is tested.

    describe('.execute(args)', () =>
    {
        it('should read the configuration files given as options', async () =>
        {
            await buildApp.execute(ARGUMENT_PROCESSORS.BUILD);

            expect(configurationManager.environmentFile).toBe(VALUES.ENVIRONMENT_FILE);
            expect(configurationManager.runtimeConfigFile).toBe(VALUES.CONFIG_FILE);
        });

        it('should build with the runtime configuration and log level', async () =>
        {
            await buildApp.execute(ARGUMENT_PROCESSORS.BUILD);

            expect(buildManager.configuration).toBe(CONFIGURATIONS.RUNTIME);
            expect(buildManager.logLevel).toBe(LogLevels.DEBUG);
        });

        it('should leave the files and log level to the managers when no options are given', async () =>
        {
            await buildApp.execute(ARGUMENT_PROCESSORS.BUILD_WITHOUT_OPTIONS);

            expect(configurationManager.environmentFile).toBeUndefined();
            expect(configurationManager.runtimeConfigFile).toBeUndefined();
            expect(buildManager.logLevel).toBeUndefined();
        });

        it('should throw when the log level is invalid', async () =>
        {
            const promise = buildApp.execute(ARGUMENT_PROCESSORS.BUILD_INVALID_LOG_LEVEL);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
        });

        it('should read a log level given as the next argument', async () =>
        {
            const promise = buildApp.execute(ARGUMENT_PROCESSORS.BUILD_INVALID_LOG_LEVEL_SPACED);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
        });
    });
});
