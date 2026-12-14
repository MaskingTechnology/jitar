
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ARGUMENT_PROCESSORS, COMMANDS, memoryConsole, OUTPUTS } from './fixtures';

const showHelp = COMMANDS.SHOW_HELP;

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();
});

describe('commands/ShowHelp', () =>
{
    describe('.execute(args)', () =>
    {
        it('should list all commands when no command is given', async () =>
        {
            await showHelp.execute(ARGUMENT_PROCESSORS.HELP);

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should list all commands when an unknown command is given', async () =>
        {
            await showHelp.execute(ARGUMENT_PROCESSORS.HELP_UNKNOWN);

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should show the details of a command without options', async () =>
        {
            await showHelp.execute(ARGUMENT_PROCESSORS.HELP_SIMPLE);

            expect(memoryConsole.messages).toEqual(OUTPUTS.SIMPLE_DETAILS);
        });

        it('should show the details of a command with required, optional, default and falsy default options', async () =>
        {
            await showHelp.execute(ARGUMENT_PROCESSORS.HELP_COMPLEX);

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMPLEX_DETAILS);
        });
    });
});
