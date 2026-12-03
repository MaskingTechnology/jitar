
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';

import { ERRORS } from './fixtures';

const fileNotRead = ERRORS.FILE_NOT_READ;

describe('files/errors/FileNotRead', () =>
{
    it('should be a server error', () =>
    {
        expect(fileNotRead).toBeInstanceOf(ServerError);
    });

    it('should only contain the given filename in its message', () =>
    {
        expect(fileNotRead.message).toBe(ERRORS.FILE_NOT_READ_MESSAGE);
    });
});
