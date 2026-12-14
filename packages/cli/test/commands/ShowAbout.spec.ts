
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ARGUMENT_PROCESSORS, COMMANDS, memoryConsole } from './fixtures';

const showAbout = COMMANDS.SHOW_ABOUT;

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();
});

describe('commands/ShowAbout', () =>
{
    describe('.execute(args)', () =>
    {
        it('should show the information about Jitar', async () =>
        {
            await showAbout.execute(ARGUMENT_PROCESSORS.EMPTY);

            expect(memoryConsole.messages).toHaveLength(1);
            expect(memoryConsole.lastMessage).toContain('https://jitar.dev');
            expect(memoryConsole.lastMessage).toContain('https://masking.tech');
        });
    });
});
