
import { describe, expect, it } from 'vitest';

import { FILES } from './fixtures';

const bufferFile = FILES.BUFFER;
const stringFile = FILES.STRING;

describe('files/models/File', () =>
{
    describe('.path', () =>
    {
        it('should return the path of the file', () =>
        {
            const path = bufferFile.path;

            expect(path).toBe(FILES.BUFFER_PATH);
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
});
