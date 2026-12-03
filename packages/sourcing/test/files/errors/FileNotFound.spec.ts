
import { describe, expect, it } from 'vitest';

import { NotFound } from '@jitar/errors';

import { ERRORS } from './fixtures';

const fileNotFound = ERRORS.FILE_NOT_FOUND;

describe('files/errors/FileNotFound', () =>
{
    it('should be a not found error', () =>
    {
        expect(fileNotFound).toBeInstanceOf(NotFound);
    });

    it('should only contain the given filename in its message', () =>
    {
        expect(fileNotFound.message).toBe(ERRORS.FILE_NOT_FOUND_MESSAGE);
    });
});
