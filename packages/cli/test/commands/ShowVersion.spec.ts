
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
    // The actual version number depends on the location of the bundled package.json,
    // so only the format of the version is checked here

    describe('.execute(args)', () =>
    {
        it('should show the version number', async () =>
        {
            await showVersion.execute(ARGUMENT_PROCESSORS.EMPTY);

            expect(memoryConsole.messages).toHaveLength(1);
            expect(memoryConsole.lastMessage).toMatch(VALUES.VERSION_PATTERN);
        });
    });
});
