
import { describe, expect, it } from 'vitest';

import { Forbidden } from '@jitar/errors';

import { ERRORS } from './fixtures';

const invalidPath = ERRORS.INVALID_PATH;

describe('files/errors/InvalidPath', () =>
{
    it('should be a forbidden error', () =>
    {
        expect(invalidPath).toBeInstanceOf(Forbidden);
    });

    it('should only contain the given path in its message', () =>
    {
        expect(invalidPath.message).toBe(ERRORS.INVALID_PATH_MESSAGE);
    });
});
