
import { describe, expect, it } from 'vitest';

import { BadRequest, NotImplemented } from '@jitar/errors';

import { ERROR_CATEGORIES, ERROR_MESSAGES } from './fixtures';

// The status code of an error is derived from its @jitar/errors base (ErrorConverter in @jitar/execution).

describe('errors', () =>
{
    it('should let input errors extend BadRequest', () =>
    {
        for (const error of ERROR_CATEGORIES.INPUT)
        {
            expect(error).toBeInstanceOf(BadRequest);
        }
    });

    it('should let unsupported value errors extend NotImplemented', () =>
    {
        for (const error of ERROR_CATEGORIES.UNSUPPORTED)
        {
            expect(error).toBeInstanceOf(NotImplemented);
        }
    });

    it('should not let server errors extend BadRequest or NotImplemented', () =>
    {
        for (const error of ERROR_CATEGORIES.SERVER)
        {
            expect(error).not.toBeInstanceOf(BadRequest);
            expect(error).not.toBeInstanceOf(NotImplemented);
        }
    });

    it('should quote the values and write the type names as JavaScript does', () =>
    {
        for (const { error, message } of Object.values(ERROR_MESSAGES))
        {
            expect(error.message).toBe(message);
        }
    });
});
