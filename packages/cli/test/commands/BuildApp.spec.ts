
import { describe, expect, it } from 'vitest';

import { LogLevels } from '@jitar/logging';

import { ARGUMENT_PROCESSORS, buildManager, COMMANDS, CONFIGURATIONS } from './fixtures';

const buildApp = COMMANDS.BUILD_APP;

describe('commands/BuildApp', () =>
{
    // Building an application is tested in the build package, and reading the runtime options in
    // utils/RuntimeSettingsLoader. The managers are replaced with memory versions here, so only what
    // the command passes on is tested.

    describe('.execute(args)', () =>
    {
        it('should build with the runtime configuration and log level', async () =>
        {
            await buildApp.execute(ARGUMENT_PROCESSORS.BUILD);

            expect(buildManager.configuration).toBe(CONFIGURATIONS.RUNTIME);
            expect(buildManager.logLevel).toBe(LogLevels.DEBUG);
        });
    });
});
