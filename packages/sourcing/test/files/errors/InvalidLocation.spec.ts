
import { describe, expect, it } from 'vitest';

import { Forbidden } from '@jitar/errors';

import { ERRORS } from './fixtures';

const invalidLocation = ERRORS.INVALID_LOCATION;

describe('files/errors/InvalidLocation', () =>
{
    it('should be a forbidden error', () =>
    {
        expect(invalidLocation).toBeInstanceOf(Forbidden);
    });

    it('should only contain the given location in its message', () =>
    {
        expect(invalidLocation.message).toBe(ERRORS.INVALID_LOCATION_MESSAGE);
    });
});
