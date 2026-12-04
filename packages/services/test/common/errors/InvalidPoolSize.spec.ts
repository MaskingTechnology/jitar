
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';

import { ERRORS } from './fixtures';

const invalidPoolSize = ERRORS.INVALID_POOL_SIZE;

describe('common/errors/InvalidPoolSize', () =>
{
    it('should be a server error', () =>
    {
        expect(invalidPoolSize).toBeInstanceOf(ServerError);
    });

    it('should contain the given size in its message', () =>
    {
        expect(invalidPoolSize.message).toBe(ERRORS.INVALID_POOL_SIZE_MESSAGE);
    });

    it('should have the given size', () =>
    {
        expect(invalidPoolSize.size).toBe(ERRORS.INVALID_POOL_SIZE_SIZE);
    });
});
