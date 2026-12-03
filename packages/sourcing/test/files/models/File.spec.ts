
import { describe, expect, it } from 'vitest';

import { FILES } from './fixtures';

const bufferFile = FILES.BUFFER;
const stringFile = FILES.STRING;

describe('files/models/File', () =>
{
    describe('.location', () =>
    {
        it('should return the location of the file', () =>
        {
            const location = bufferFile.location;

            expect(location).toBe(FILES.BUFFER_LOCATION);
        });
    });

    describe('.type', () =>
    {
        it('should return the mime type of the file', () =>
        {
            const type = bufferFile.type;

            expect(type).toBe(FILES.BUFFER_TYPE);
        });
    });

    describe('.content', () =>
    {
        it('should return buffer content', () =>
        {
            const content = bufferFile.content;

            expect(content).toBe(FILES.BUFFER_CONTENT);
        });

        it('should return string content', () =>
        {
            const content = stringFile.content;

            expect(content).toBe(FILES.STRING_CONTENT);
        });
    });

    describe('.size', () =>
    {
        it('should return the size of buffer content', () =>
        {
            const size = bufferFile.size;

            expect(size).toBe(FILES.BUFFER_SIZE);
        });

        it('should return the size of string content', () =>
        {
            const size = stringFile.size;

            expect(size).toBe(FILES.STRING_SIZE);
        });

        // TODO: Add a test for multi-byte string content (REVIEW_RESULTS.md, IMP-03)
    });
});
