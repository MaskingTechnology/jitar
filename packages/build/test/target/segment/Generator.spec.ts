
import { describe, expect, it } from 'vitest';

import { InvalidVersionNumber } from '@jitar/execution';

import { GENERATORS, OUTPUTS } from './fixtures';

describe('target/segment/Generator', () =>
{
    describe('.generate()', () =>
    {
        describe('imports', () =>
        {
            it('should only import the runtime for a segment without modules', () =>
            {
                const code = GENERATORS.EMPTY.generate();

                expect(code).toBe(OUTPUTS.EMPTY_SEGMENT);
            });

            it('should import classes from the common module and implementations from the segment module', () =>
            {
                const code = GENERATORS.ORDER.generate();

                expect(code).toBe(OUTPUTS.ORDER_SEGMENT);
            });

            it('should import implementations from the original module without a scope', () =>
            {
                const code = GENERATORS.UNSCOPED.generate();

                expect(code).toBe(OUTPUTS.UNSCOPED_SEGMENT);
            });

            it('should not import an unsegmented module', () =>
            {
                const code = GENERATORS.UNSEGMENTED_MODULE.generate();

                expect(code).toBe(OUTPUTS.UNSEGMENTED_MODULE_SEGMENT);
            });

            it('should only import the common module for a segmented module with classes only', () =>
            {
                const code = GENERATORS.CLASS_ONLY.generate();

                expect(code).toBe(OUTPUTS.CLASS_ONLY_SEGMENT);
            });

            it('should import a segmented module without members for its side effects', () =>
            {
                const code = GENERATORS.NO_MEMBERS.generate();

                expect(code).toBe(OUTPUTS.NO_MEMBERS_SEGMENT);
            });
        });

        describe('procedures', () =>
        {
            it('should add every implementation of a procedure with its version and access', () =>
            {
                const code = GENERATORS.VERSIONED.generate();

                expect(code).toBe(OUTPUTS.VERSIONED_SEGMENT);
            });

            it('should describe nested destructured, optional destructured and rest parameters', () =>
            {
                const code = GENERATORS.PARAMETERS.generate();

                expect(code).toBe(OUTPUTS.PARAMETERS_SEGMENT);
            });

            it('should describe renamed and nested destructured properties by their key', () =>
            {
                const code = GENERATORS.PROPERTIES.generate();

                expect(code).toBe(OUTPUTS.PROPERTIES_SEGMENT);
            });

            it('should throw an invalid version number error for an implementation with an invalid version', () =>
            {
                const run = () => GENERATORS.INVALID_VERSION.generate();

                expect(run).toThrow(new InvalidVersionNumber('1.2.3.4'));
            });
        });
    });
});
