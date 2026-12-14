
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ARGUMENT_PROCESSORS, COMMANDS, memoryConsole, VALUES } from './fixtures';

const showVersion = COMMANDS.SHOW_VERSION;

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();
});

describe('commands/ShowVersion', () =>
{
    describe('.execute(args)', () =>
    {
        it('should show the given version number', async () =>
        {
            await showVersion.execute(ARGUMENT_PROCESSORS.EMPTY);

            expect(memoryConsole.messages).toEqual([VALUES.VERSION_OUTPUT]);
        });
    });
});
