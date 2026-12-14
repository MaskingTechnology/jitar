
import { describe, expect, it } from 'vitest';

import MissingArgument from '../src/errors/MissingArgument';

import { ARGUMENT_PROCESSORS } from './fixtures';

const generalProcessor = ARGUMENT_PROCESSORS.GENERAL;
const spacedProcessor = ARGUMENT_PROCESSORS.SPACED_OPTIONS;
const noCommandProcessor = ARGUMENT_PROCESSORS.NO_COMMAND;

describe('ArgumentProcessor', () =>
{
    describe('.getCommand()', () =>
    {
        it('should get the third argument as command', () =>
        {
            const command = generalProcessor.getCommand();

            expect(command).toBe('command');
        });

        it('should return undefined when no command is given', () =>
        {
            const command = noCommandProcessor.getCommand();

            expect(command).toBeUndefined();
        });
    });

    describe('.containsKey(key)', () =>
    {
        it('should tell it contains a key with a value', () =>
        {
            const containsKey = generalProcessor.containsKey('key');

            expect(containsKey).toBeTruthy();
        });

        it('should tell it contains a key without a value', () =>
        {
            const containsKey = generalProcessor.containsKey('flag');

            expect(containsKey).toBeTruthy();
        });

        it('should tell it does not contain a missing key', () =>
        {
            const containsKey = generalProcessor.containsKey('missing');

            expect(containsKey).toBeFalsy();
        });

        it('should not contain the command as key', () =>
        {
            const containsKey = generalProcessor.containsKey('command');

            expect(containsKey).toBeFalsy();
        });

        it('should not contain the value of an option as key', () =>
        {
            const containsKey = spacedProcessor.containsKey('value');

            expect(containsKey).toBeFalsy();
        });

        it('should contain both of two plain arguments as keys', () =>
        {
            const containsPlain = spacedProcessor.containsKey('plain');
            const containsOther = spacedProcessor.containsKey('other');

            expect(containsPlain).toBeTruthy();
            expect(containsOther).toBeTruthy();
        });
    });

    describe('.getRequiredArgument(name)', () =>
    {
        it('should return the argument value', () =>
        {
            const value = generalProcessor.getRequiredArgument('key');

            expect(value).toBe('value');
        });

        it('should return the argument value with trimmed key and value', () =>
        {
            const value = generalProcessor.getRequiredArgument('spaced');

            expect(value).toBe('value');
        });

        it('should return the argument value containing the separator', () =>
        {
            const value = generalProcessor.getRequiredArgument('separated');

            expect(value).toBe('a=b');
        });

        it('should return an empty argument value', () =>
        {
            const value = generalProcessor.getRequiredArgument('empty');

            expect(value).toBe('');
        });

        it('should throw when the argument value is missing', () =>
        {
            const run = () => generalProcessor.getRequiredArgument('flag');

            expect(run).toThrow(new MissingArgument('flag'));
        });

        it('should throw when the argument key is missing', () =>
        {
            const run = () => generalProcessor.getRequiredArgument('missing');

            expect(run).toThrow(new MissingArgument('missing'));
        });

        it('should return the option value given as the next argument', () =>
        {
            const value = spacedProcessor.getRequiredArgument('--option');

            expect(value).toBe('value');
        });

        it('should return the trimmed option value given as the next argument', () =>
        {
            const value = spacedProcessor.getRequiredArgument('--padded');

            expect(value).toBe('value');
        });

        it('should return the option value after an option without a value', () =>
        {
            const value = spacedProcessor.getRequiredArgument('--assigned');

            expect(value).toBe('value');
        });

        it('should throw when an option is followed by another option', () =>
        {
            const run = () => spacedProcessor.getRequiredArgument('--flag');

            expect(run).toThrow(new MissingArgument('--flag'));
        });

        it('should throw when the last option has no value', () =>
        {
            const run = () => spacedProcessor.getRequiredArgument('--last');

            expect(run).toThrow(new MissingArgument('--last'));
        });
    });

    describe('.getOptionalArgument(name, defaultValue)', () =>
    {
        it('should return the argument value', () =>
        {
            const value = generalProcessor.getOptionalArgument('key', 'default');

            expect(value).toBe('value');
        });

        it('should return the default value when the argument value is missing', () =>
        {
            const value = generalProcessor.getOptionalArgument('flag', 'default');

            expect(value).toBe('default');
        });

        it('should return the default value when the argument key is missing', () =>
        {
            const value = generalProcessor.getOptionalArgument('missing', 'default');

            expect(value).toBe('default');
        });

        it('should return the option value given as the next argument', () =>
        {
            const value = spacedProcessor.getOptionalArgument('--option', 'default');

            expect(value).toBe('value');
        });

        it('should return the default value when a plain argument is followed by another one', () =>
        {
            const value = spacedProcessor.getOptionalArgument('plain', 'default');

            expect(value).toBe('default');
        });
    });

    describe('.getOptionalArgument(name)', () =>
    {
        it('should return the argument value', () =>
        {
            const value = generalProcessor.getOptionalArgument('key');

            expect(value).toBe('value');
        });

        it('should return undefined when the argument value is missing', () =>
        {
            const value = generalProcessor.getOptionalArgument('flag');

            expect(value).toBeUndefined();
        });

        it('should return undefined when the argument key is missing', () =>
        {
            const value = generalProcessor.getOptionalArgument('missing');

            expect(value).toBeUndefined();
        });
    });
});
