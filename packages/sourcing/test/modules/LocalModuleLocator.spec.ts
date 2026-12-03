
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

        // TODO: Add tests for locations with URL characters like '#', '?' and '%' (REVIEW_RESULTS.md, BUG-03)
    });
});
