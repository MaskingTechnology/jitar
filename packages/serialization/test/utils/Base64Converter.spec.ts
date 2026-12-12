
import { describe, expect, it } from 'vitest';

import { BASE64, CONVERTERS } from './fixtures';

const converter = CONVERTERS.BASE64;

describe('utils/Base64Converter', () =>
{
    describe('.isValid(base64)', () =>
    {
        it('should accept padded base64', () =>
        {
            const results = BASE64.VALID.map(base64 => converter.isValid(base64));

            expect(results.every(result => result === true)).toBeTruthy();
        });

        it('should reject anything else', () =>
        {
            const results = BASE64.INVALID.map(base64 => converter.isValid(base64));

            expect(results.some(result => result === true)).toBeFalsy();
        });
    });

    describe('.encode(bytes)', () =>
    {
        it('should encode every byte value as Buffer does', () =>
        {
            const result = converter.encode(BASE64.ALL_BYTES);

            expect(result).toBe(BASE64.ALL_BYTES_BASE64);
        });

        it('should encode a large array', () =>
        {
            const result = converter.encode(BASE64.LARGE_BYTES);

            expect(result).toBe(BASE64.LARGE_BYTES_BASE64);
        });

        it('should encode an empty array', () =>
        {
            const result = converter.encode(BASE64.EMPTY_BYTES);

            expect(result).toBe('');
        });
    });

    describe('.decode(base64)', () =>
    {
        it('should decode every byte value', () =>
        {
            const result = converter.decode(BASE64.ALL_BYTES_BASE64);

            expect(result).toStrictEqual(BASE64.ALL_BYTES);
        });

        it('should decode a large array', () =>
        {
            const result = converter.decode(BASE64.LARGE_BYTES_BASE64);

            expect(result).toStrictEqual(BASE64.LARGE_BYTES);
        });

        it('should decode an empty string', () =>
        {
            const result = converter.decode('');

            expect(result).toStrictEqual(BASE64.EMPTY_BYTES);
        });
    });
});
