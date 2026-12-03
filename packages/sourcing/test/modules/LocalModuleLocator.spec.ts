
import { describe, expect, it } from 'vitest';

import { InvalidLocation } from '../../src';

import { MODULE_LOCATORS, MODULES } from './fixtures';

const moduleLocator = MODULE_LOCATORS.LOCAL;

describe('modules/LocalModuleLocator', () =>
{
    describe('.locate(filename)', () =>
    {
        it('should locate a relative specifier from the root', () =>
        {
            const url = moduleLocator.locate(MODULES.INPUTS.MODULE);

            expect(url).toBe(MODULES.OUTPUTS.MODULE_URL);
        });

        it('should locate a nested relative specifier from the root', () =>
        {
            const url = moduleLocator.locate(MODULES.INPUTS.NESTED_MODULE);

            expect(url).toBe(MODULES.OUTPUTS.NESTED_MODULE_URL);
        });

        it('should locate an absolute specifier from the root instead of the file system root', () =>
        {
            const url = moduleLocator.locate(MODULES.INPUTS.ABSOLUTE_MODULE);

            expect(url).toBe(MODULES.OUTPUTS.MODULE_URL);
        });

        it('should throw an error when a relative specifier is outside the root', () =>
        {
            const run = () => moduleLocator.locate(MODULES.INPUTS.OUTSIDE_MODULE);

            expect(run).toThrow(new InvalidLocation(MODULES.INPUTS.OUTSIDE_MODULE));
        });

        it('should throw an error when an absolute specifier is outside the root', () =>
        {
            const run = () => moduleLocator.locate(MODULES.INPUTS.ABSOLUTE_OUTSIDE_MODULE);

            expect(run).toThrow(new InvalidLocation(MODULES.OUTPUTS.ABSOLUTE_OUTSIDE_MODULE));
        });

        it('should escape characters with a meaning in a URL', () =>
        {
            const hashUrl = moduleLocator.locate(MODULES.INPUTS.HASH_MODULE);
            const questionMarkUrl = moduleLocator.locate(MODULES.INPUTS.QUESTION_MARK_MODULE);
            const percentUrl = moduleLocator.locate(MODULES.INPUTS.PERCENT_MODULE);
            const spaceUrl = moduleLocator.locate(MODULES.INPUTS.SPACE_MODULE);

            expect(hashUrl).toBe(MODULES.OUTPUTS.HASH_MODULE_URL);
            expect(questionMarkUrl).toBe(MODULES.OUTPUTS.QUESTION_MARK_MODULE_URL);
            expect(percentUrl).toBe(MODULES.OUTPUTS.PERCENT_MODULE_URL);
            expect(spaceUrl).toBe(MODULES.OUTPUTS.SPACE_MODULE_URL);
        });
    });
});
