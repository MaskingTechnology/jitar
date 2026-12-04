
import { describe, expect, it } from 'vitest';

import { NotFound } from '@jitar/errors';

import { ERRORS, VALUES } from './fixtures';

const unknownWorker = ERRORS.UNKNOWN_WORKER;

describe('gateway/errors/UnknownWorker', () =>
{
    it('should be a not found error, so a worker registers again', () =>
    {
        expect(unknownWorker).toBeInstanceOf(NotFound);
    });

    it('should contain the given id in its message', () =>
    {
        expect(unknownWorker.message).toBe(ERRORS.UNKNOWN_WORKER_MESSAGE);
    });

    it('should have the given id', () =>
    {
        expect(unknownWorker.id).toBe(VALUES.UNKNOWN_WORKER_ID);
    });
});
