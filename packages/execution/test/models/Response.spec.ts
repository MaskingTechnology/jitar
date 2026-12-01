
import { describe, expect, it } from 'vitest';

import StatusCodes from '../../src/definitions/StatusCodes';
import Response from '../../src/models/Response';

import { RESPONSES } from './fixtures';

const response = RESPONSES.GENERAL;
const defaultsResponse = RESPONSES.DEFAULTS;

describe('models/Response', () =>
{
    describe('.status', () =>
    {
        it('should have a status', () =>
        {
            const status = response.status;

            expect(status).toBe(StatusCodes.OK);
        });
    });

    describe('.result', () =>
    {
        const setResponse = RESPONSES.SET_RESULT;

        it('should have a result', () =>
        {
            const result = response.result;

            expect(result).toBe('result');
        });

        it('should have no result by default', () =>
        {
            const result = defaultsResponse.result;

            expect(result).toBeUndefined();
        });

        it('should replace the result', () =>
        {
            setResponse.result = 'replaced';

            expect(setResponse.result).toBe('replaced');
        });
    });

    describe('.headers', () =>
    {
        it('should have headers', () =>
        {
            const headers = response.headers;

            expect(headers.size).toBe(1);
            expect(headers.get('content-type')).toBe('application/json');
        });

        it('should have no headers by default', () =>
        {
            const headers = defaultsResponse.headers;

            expect(headers.size).toBe(0);
        });

        it('should have lower case header names when given mixed case names', () =>
        {
            const headers = RESPONSES.MIXED_CASE_HEADERS.headers;

            expect(headers.get('content-type')).toBe('application/json');
            expect(headers.has('Content-Type')).toBeFalsy();
        });
    });

    describe('constructor', () =>
    {
        const sourceResponse = RESPONSES.SOURCE;

        it('should not change the given headers', () =>
        {
            const targetResponse = new Response(sourceResponse.status, sourceResponse.result, sourceResponse.headers);

            targetResponse.setHeader('X-Custom-Header', 'custom');

            expect(sourceResponse.hasHeader('x-custom-header')).toBeFalsy();
        });
    });

    describe('.clearHeaders()', () =>
    {
        const clearResponse = RESPONSES.CLEAR_HEADERS;

        it('should remove all headers', () =>
        {
            clearResponse.clearHeaders();

            expect(clearResponse.headers.size).toBe(0);
        });
    });

    describe('.setHeader(name, value)', () =>
    {
        const setResponse = RESPONSES.SET_HEADER;

        it('should add a new header with a lower case name', () =>
        {
            setResponse.setHeader('X-Custom-Header', 'custom');

            expect(setResponse.headers.get('x-custom-header')).toBe('custom');
        });

        it('should replace an existing header case-insensitively', () =>
        {
            setResponse.setHeader('Content-Type', 'text/plain');

            expect(setResponse.headers.size).toBe(2);
            expect(setResponse.headers.get('content-type')).toBe('text/plain');
        });
    });

    describe('.getHeader(name)', () =>
    {
        it('should get an existing header case-insensitively', () =>
        {
            const lowerCaseValue = response.getHeader('content-type');
            const mixedCaseValue = response.getHeader('Content-Type');

            expect(lowerCaseValue).toBe('application/json');
            expect(mixedCaseValue).toBe('application/json');
        });

        it('should not get a non-existing header', () =>
        {
            const value = response.getHeader('nonExisting');

            expect(value).toBeUndefined();
        });
    });

    describe('.hasHeader(name)', () =>
    {
        it('should have an existing header case-insensitively', () =>
        {
            const hasLowerCaseHeader = response.hasHeader('content-type');
            const hasMixedCaseHeader = response.hasHeader('Content-Type');

            expect(hasLowerCaseHeader).toBeTruthy();
            expect(hasMixedCaseHeader).toBeTruthy();
        });

        it('should not have a non-existing header', () =>
        {
            const hasHeader = response.hasHeader('nonExisting');

            expect(hasHeader).toBeFalsy();
        });
    });

    describe('.removeHeader(name)', () =>
    {
        const removeResponse = RESPONSES.REMOVE_HEADER;

        it('should remove an existing header case-insensitively', () =>
        {
            removeResponse.removeHeader('Content-Type');

            expect(removeResponse.hasHeader('content-type')).toBeFalsy();
        });
    });
});
