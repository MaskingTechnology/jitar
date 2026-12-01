
import { describe, expect, it } from 'vitest';

import RunModes from '../../src/definitions/RunModes';
import Request from '../../src/models/Request';

import { REQUESTS, VERSIONS } from './fixtures';

const request = REQUESTS.GENERAL;

describe('models/Request', () =>
{
    describe('.fqn', () =>
    {
        it('should have a fqn', () =>
        {
            const fqn = request.fqn;

            expect(fqn).toBe('greet');
        });
    });

    describe('.version', () =>
    {
        it('should have a version', () =>
        {
            const version = request.version;

            expect(version).toBe(VERSIONS.ACTUAL);
        });
    });

    describe('.args', () =>
    {
        it('should have arguments', () =>
        {
            const args = request.args;

            expect(args.size).toBe(1);
            expect(args.get('name')).toBe('John Doe');
        });
    });

    describe('.headers', () =>
    {
        it('should have headers', () =>
        {
            const headers = request.headers;

            expect(headers.size).toBe(1);
            expect(headers.get('content-type')).toBe('application/json');
        });

        it('should have lower case header names when given mixed case names', () =>
        {
            const headers = REQUESTS.MIXED_CASE_HEADERS.headers;

            expect(headers.get('content-type')).toBe('application/json');
            expect(headers.has('Content-Type')).toBeFalsy();
        });
    });

    describe('constructor', () =>
    {
        const sourceRequest = REQUESTS.SOURCE;

        it('should not change the given arguments and headers', () =>
        {
            const targetRequest = new Request('target', sourceRequest.version, sourceRequest.args, sourceRequest.headers, sourceRequest.mode);

            targetRequest.setArgument('age', 42);
            targetRequest.setHeader('X-Custom-Header', 'custom');

            expect(sourceRequest.hasArgument('age')).toBeFalsy();
            expect(sourceRequest.hasHeader('x-custom-header')).toBeFalsy();
        });
    });

    describe('.mode', () =>
    {
        it('should have a run mode', () =>
        {
            const mode = request.mode;

            expect(mode).toBe(RunModes.NORMAL);
        });
    });

    describe('.clearArguments()', () =>
    {
        const clearRequest = REQUESTS.CLEAR_ARGUMENTS;

        it('should remove all arguments', () =>
        {
            clearRequest.clearArguments();

            expect(clearRequest.args.size).toBe(0);
        });
    });

    describe('.setArgument(name, value)', () =>
    {
        const setRequest = REQUESTS.SET_ARGUMENT;

        it('should add a new argument', () =>
        {
            setRequest.setArgument('age', 42);

            expect(setRequest.getArgument('age')).toBe(42);
        });

        it('should replace an existing argument', () =>
        {
            setRequest.setArgument('name', 'Jane Doe');

            expect(setRequest.getArgument('name')).toBe('Jane Doe');
        });
    });

    describe('.getArgument(name)', () =>
    {
        it('should get an existing argument', () =>
        {
            const value = request.getArgument('name');

            expect(value).toBe('John Doe');
        });

        it('should not get a non-existing argument', () =>
        {
            const value = request.getArgument('nonExisting');

            expect(value).toBeUndefined();
        });
    });

    describe('.hasArgument(name)', () =>
    {
        it('should have an existing argument', () =>
        {
            const hasArgument = request.hasArgument('name');

            expect(hasArgument).toBeTruthy();
        });

        it('should not have a non-existing argument', () =>
        {
            const hasArgument = request.hasArgument('nonExisting');

            expect(hasArgument).toBeFalsy();
        });
    });

    describe('.removeArgument(name)', () =>
    {
        const removeRequest = REQUESTS.REMOVE_ARGUMENT;

        it('should remove an existing argument', () =>
        {
            removeRequest.removeArgument('name');

            expect(removeRequest.hasArgument('name')).toBeFalsy();
        });
    });

    describe('.clearHeaders()', () =>
    {
        const clearRequest = REQUESTS.CLEAR_HEADERS;

        it('should remove all headers', () =>
        {
            clearRequest.clearHeaders();

            expect(clearRequest.headers.size).toBe(0);
        });
    });

    describe('.setHeader(name, value)', () =>
    {
        const setRequest = REQUESTS.SET_HEADER;

        it('should add a new header with a lower case name', () =>
        {
            setRequest.setHeader('X-Custom-Header', 'custom');

            expect(setRequest.headers.get('x-custom-header')).toBe('custom');
        });

        it('should replace an existing header case-insensitively', () =>
        {
            setRequest.setHeader('Content-Type', 'text/plain');

            expect(setRequest.headers.size).toBe(2);
            expect(setRequest.headers.get('content-type')).toBe('text/plain');
        });
    });

    describe('.getHeader(name)', () =>
    {
        it('should get an existing header case-insensitively', () =>
        {
            const lowerCaseValue = request.getHeader('content-type');
            const mixedCaseValue = request.getHeader('Content-Type');

            expect(lowerCaseValue).toBe('application/json');
            expect(mixedCaseValue).toBe('application/json');
        });

        it('should not get a non-existing header', () =>
        {
            const value = request.getHeader('nonExisting');

            expect(value).toBeUndefined();
        });
    });

    describe('.hasHeader(name)', () =>
    {
        it('should have an existing header case-insensitively', () =>
        {
            const hasLowerCaseHeader = request.hasHeader('content-type');
            const hasMixedCaseHeader = request.hasHeader('Content-Type');

            expect(hasLowerCaseHeader).toBeTruthy();
            expect(hasMixedCaseHeader).toBeTruthy();
        });

        it('should not have a non-existing header', () =>
        {
            const hasHeader = request.hasHeader('nonExisting');

            expect(hasHeader).toBeFalsy();
        });
    });

    describe('.removeHeader(name)', () =>
    {
        const removeRequest = REQUESTS.REMOVE_HEADER;

        it('should remove an existing header case-insensitively', () =>
        {
            removeRequest.removeHeader('Content-Type');

            expect(removeRequest.hasHeader('content-type')).toBeFalsy();
        });
    });
});
