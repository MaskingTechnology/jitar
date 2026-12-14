
import { describe, expect, it } from 'vitest';

import MissingArgument from '../../src/errors/MissingArgument';
import MissingOptionValue from '../../src/errors/MissingOptionValue';
import UnknownOption from '../../src/errors/UnknownOption';

import { optionValidator, VALIDATED_ARGUMENTS, VALIDATED_COMMANDS } from './fixtures';

describe('utils/OptionValidator', () =>
{
    describe('.validate(command, args)', () =>
    {
        it('should accept declared options with values', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.OPTIONS, VALIDATED_ARGUMENTS.VALID);

            expect(run).not.toThrow();
        });

        it('should accept a missing optional option', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.OPTIONS, VALIDATED_ARGUMENTS.REQUIRED_ONLY);

            expect(run).not.toThrow();
        });

        it('should throw when an option is not declared', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.OPTIONS, VALIDATED_ARGUMENTS.UNKNOWN_OPTION);

            expect(run).toThrow(new UnknownOption('options', '--unknown'));
        });

        it('should throw when a required option is missing', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.OPTIONS, VALIDATED_ARGUMENTS.MISSING_REQUIRED);

            expect(run).toThrow(new MissingArgument('--required'));
        });

        it('should throw when an option has no value', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.OPTIONS, VALIDATED_ARGUMENTS.MISSING_VALUE);

            expect(run).toThrow(new MissingOptionValue('--optional'));
        });

        it('should throw when a required option has no value', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.OPTIONS, VALIDATED_ARGUMENTS.MISSING_REQUIRED_VALUE);

            expect(run).toThrow(new MissingOptionValue('--required'));
        });

        it('should ignore plain arguments and positional declarations', () =>
        {
            const run = () => optionValidator.validate(VALIDATED_COMMANDS.POSITIONAL, VALIDATED_ARGUMENTS.PLAIN);

            expect(run).not.toThrow();
        });
    });
});
