
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Cli from '../src/Cli';
import CommandNotFound from '../src/errors/CommandNotFound';

import { ARGUMENTS, memoryConsole, OUTPUTS } from './fixtures';

const originalArguments = process.argv;

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();

    process.argv = originalArguments;
});

describe('Cli', () =>
{
    // The Cli reads process.argv on construction, so it is created per test

    describe('.start()', () =>
    {
        it('should run the command from the process arguments', async () =>
        {
            process.argv = ARGUMENTS.ABOUT;
            const cli = new Cli();

            await cli.start();

            expect(memoryConsole.lastMessage).toContain('https://jitar.dev');
        });

        it('should show help when no command is given', async () =>
        {
            process.argv = ARGUMENTS.NO_COMMAND;
            const cli = new Cli();

            await cli.start();

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should reject when the command does not exist', async () =>
        {
            process.argv = ARGUMENTS.UNKNOWN;
            const cli = new Cli();

            const promise = cli.start();

            await expect(promise).rejects.toEqual(new CommandNotFound('unknown'));
        });
    });
});
