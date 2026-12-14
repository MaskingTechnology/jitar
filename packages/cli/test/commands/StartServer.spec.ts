
import { describe, expect, it } from 'vitest';

import MissingArgument from '../../src/errors/MissingArgument';

import { ARGUMENT_PROCESSORS, COMMANDS, VALUES } from './fixtures';

const startServer = COMMANDS.START_SERVER;

describe('commands/StartServer', () =>
{
    // Starting a server is not tested here, because the configuration manager and server
    // are created internally and use the file system and network.

    describe('.execute(args)', () =>
    {
        it('should throw when the service argument is missing', async () =>
        {
            const promise = startServer.execute(ARGUMENT_PROCESSORS.START_WITHOUT_SERVICE);

            await expect(promise).rejects.toEqual(new MissingArgument('--service'));
        });

        it('should throw when the log level is invalid', async () =>
        {
            const promise = startServer.execute(ARGUMENT_PROCESSORS.START_INVALID_LOG_LEVEL);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
        });

        it('should read the service and log level given as the next argument', async () =>
        {
            const promise = startServer.execute(ARGUMENT_PROCESSORS.START_INVALID_LOG_LEVEL_SPACED);

            await expect(promise).rejects.toEqual(new Error(`Invalid log level '${VALUES.INVALID_LOG_LEVEL}'`));
        });
    });
});
