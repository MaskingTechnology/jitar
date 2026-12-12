
import { describe, expect, it } from 'vitest';

import ConflictingImplementation from '../../../src/source/segment/errors/ConflictingImplementation';
import ConflictingProcedure from '../../../src/source/segment/errors/ConflictingProcedure';
import Validator from '../../../src/source/segment/Validator';

import { FILENAMES } from './models/fixtures';
import { SEGMENTATIONS } from './fixtures';

const validator = new Validator();

describe('source/segment/Validator', () =>
{
    describe('.validate(segmentation)', () =>
    {
        it('should accept the same implementation in multiple segments', () =>
        {
            const run = () => validator.validate(SEGMENTATIONS.VALID);

            expect(run).not.toThrow();
        });

        it('should throw a conflicting implementation error for an export that differs between segments', () =>
        {
            const run = () => validator.validate(SEGMENTATIONS.CONFLICTING_IMPLEMENTATION);

            expect(run).toThrow(new ConflictingImplementation(FILENAMES.ACCOUNT, 'getBalance', 'first', 'second'));
        });

        it('should throw a conflicting procedure error for a procedure that differs between segments', () =>
        {
            const run = () => validator.validate(SEGMENTATIONS.CONFLICTING_PROCEDURE);

            expect(run).toThrow(new ConflictingProcedure('domain/getBalance', 'first', 'second'));
        });
    });
});
