
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CommandNotFound from '../src/errors/CommandNotFound';
import UnknownOption from '../src/errors/UnknownOption';

import { ARGUMENT_PROCESSORS, commandRunner, memoryConsole, OUTPUTS, VALUES } from './fixtures';

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();
});

describe('CommandRunner', () =>
{
    describe('.run(name, args)', () =>
    {
        it('should run the command with the given name', async () =>
        {
            await commandRunner.run('about', ARGUMENT_PROCESSORS.NO_COMMAND);

            expect(memoryConsole.lastMessage).toContain('https://jitar.dev');
        });

        it('should register all commands for the help command', async () =>
        {
            await commandRunner.run('help', ARGUMENT_PROCESSORS.HELP);

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should pass the version number to the version command', async () =>
        {
            await commandRunner.run('version', ARGUMENT_PROCESSORS.NO_COMMAND);

            expect(memoryConsole.messages).toEqual([VALUES.VERSION_OUTPUT]);
        });

        it('should pass the arguments to the command', async () =>
        {
            await commandRunner.run('help', ARGUMENT_PROCESSORS.HELP_BUILD);

            expect(memoryConsole.messages).toEqual(OUTPUTS.BUILD_DETAILS);
        });

        it('should reject when the command does not exist', async () =>
        {
            const promise = commandRunner.run('unknown', ARGUMENT_PROCESSORS.NO_COMMAND);

            await expect(promise).rejects.toEqual(new CommandNotFound('unknown'));
        });

        it('should point to the help command when the command does not exist', async () =>
        {
            const promise = commandRunner.run('unknown', ARGUMENT_PROCESSORS.NO_COMMAND);

            await expect(promise).rejects.toThrow(VALUES.UNKNOWN_COMMAND_MESSAGE);
        });

        it('should validate the options before running the command', async () =>
        {
            const promise = commandRunner.run('help', ARGUMENT_PROCESSORS.HELP_UNKNOWN_OPTION);

            await expect(promise).rejects.toEqual(new UnknownOption('help', '--verbose'));
            expect(memoryConsole.messages).toEqual([]);
        });
    });
});
