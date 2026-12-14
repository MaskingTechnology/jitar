
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Cli from '../src/Cli';
import CommandNotFound from '../src/errors/CommandNotFound';

import { ARGUMENTS, commandRunner, memoryConsole, OUTPUTS } from './fixtures';

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();
});

describe('Cli', () =>
{
    describe('.start()', () =>
    {
        it('should run the command from the given arguments', async () =>
        {
            const cli = new Cli(ARGUMENTS.ABOUT, commandRunner);

            await cli.start();

            expect(memoryConsole.lastMessage).toContain('https://jitar.dev');
        });

        it('should show help when no command is given', async () =>
        {
            const cli = new Cli(ARGUMENTS.NO_COMMAND, commandRunner);

            await cli.start();

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should reject when the command does not exist', async () =>
        {
            const cli = new Cli(ARGUMENTS.UNKNOWN, commandRunner);

            const promise = cli.start();

            await expect(promise).rejects.toEqual(new CommandNotFound('unknown'));
        });
    });
});
