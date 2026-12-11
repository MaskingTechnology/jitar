
import { describe, expect, it } from 'vitest';

import MissingArgument from '../../src/errors/MissingArgument';

import { ARGUMENT_PROCESSORS, COMMANDS } from './fixtures';

const initApp = COMMANDS.INIT_APP;

describe('commands/InitApp', () =>
{
    // Initializing a project is not tested here, because the InitManager is created
    // internally and writes to the file system. It is tested in the init package.

    describe('.execute(args)', () =>
    {
        it('should throw when the name argument is missing', async () =>
        {
            const promise = initApp.execute(ARGUMENT_PROCESSORS.INIT_WITHOUT_NAME);

            await expect(promise).rejects.toEqual(new MissingArgument('--name'));
        });

        it('should throw when the template argument is missing', async () =>
        {
            const promise = initApp.execute(ARGUMENT_PROCESSORS.INIT_WITHOUT_TEMPLATE);

            await expect(promise).rejects.toEqual(new MissingArgument('--template'));
        });
    });
});
