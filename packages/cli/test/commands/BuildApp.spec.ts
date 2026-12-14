
import { describe, expect, it } from 'vitest';

import { ARGUMENT_PROCESSORS, COMMANDS, VALUES } from './fixtures';

const buildApp = COMMANDS.BUILD_APP;

describe('commands/BuildApp', () =>
{
    // Building an application is not tested here, because the configuration and build
    // managers are created internally and use the file system. It is tested in the build package.

    describe('.execute(args)', () =>
    {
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
