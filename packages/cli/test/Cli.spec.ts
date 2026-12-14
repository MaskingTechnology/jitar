
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Cli from '../src/Cli';
import CommandNotFound from '../src/errors/CommandNotFound';

import { ARGUMENTS, memoryConsole, OUTPUTS, VALUES } from './fixtures';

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
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.ABOUT);

            await cli.start();

            expect(memoryConsole.lastMessage).toContain('https://jitar.dev');
        });

        it('should show help when no command is given', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.NO_COMMAND);

            await cli.start();

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should pass the version number to the commands it creates', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.VERSION);

            await cli.start();

            expect(memoryConsole.messages).toEqual([VALUES.VERSION_OUTPUT]);
        });

        it('should reject when the command does not exist', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.UNKNOWN);

            const promise = cli.start();

            await expect(promise).rejects.toEqual(new CommandNotFound('unknown'));
        });

        it('should point to the help command when the command does not exist', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.UNKNOWN);

            const promise = cli.start();

            await expect(promise).rejects.toThrow(VALUES.UNKNOWN_COMMAND_MESSAGE);
        });

        it('should show the version for the --version flag', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.VERSION_FLAG);

            await cli.start();

            expect(memoryConsole.messages).toEqual([VALUES.VERSION_OUTPUT]);
        });

        it('should show the version for the -v flag', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.VERSION_SHORT_FLAG);

            await cli.start();

            expect(memoryConsole.messages).toEqual([VALUES.VERSION_OUTPUT]);
        });

        it('should show help for the --help flag', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.HELP_FLAG);

            await cli.start();

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should show help for the -h flag', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.HELP_SHORT_FLAG);

            await cli.start();

            expect(memoryConsole.messages).toEqual(OUTPUTS.COMMAND_LIST);
        });

        it('should not treat an inherited object key as an alias', async () =>
        {
            const cli = new Cli(VALUES.VERSION_NUMBER, ARGUMENTS.INHERITED_KEY);

            const promise = cli.start();

            await expect(promise).rejects.toEqual(new CommandNotFound('constructor'));
        });
    });
});
