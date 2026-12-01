
import { describe, expect, it } from 'vitest';

import { ESMethod } from '../../src/model';

import { METHODS } from './fixtures';

const publicMethod = METHODS.PUBLIC;
const privateMethod = METHODS.PRIVATE;
const staticMethod = METHODS.STATIC;
const asyncMethod = METHODS.ASYNC;
const staticAsyncPrivateMethod = METHODS.STATIC_ASYNC_PRIVATE;

describe('model/ESMethod', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the method with its parameters and body', () =>
        {
            const clone = privateMethod.clone();

            expect(clone).toBeInstanceOf(ESMethod);
            expect(clone).not.toBe(privateMethod);
            expect(clone).toEqual(privateMethod);
            expect(clone.parameters[0]).not.toBe(privateMethod.parameters[0]);
            expect(clone.body).not.toBe(privateMethod.body);
        });

        it('should clone the location and async flag', () =>
        {
            const clone = staticAsyncPrivateMethod.clone();

            expect(clone.visibility).toBe('private');
            expect(clone.location).toBe('static');
            expect(clone.isAsync).toBeTruthy();
        });
    });

    describe('.toString()', () =>
    {
        it('should print a public method', () =>
        {
            const result = publicMethod.toString();

            expect(result).toBe('greet(){}');
        });

        it('should print a private method with parameters', () =>
        {
            const result = privateMethod.toString();

            expect(result).toBe('#sum(a,b=1){ return a + b; }');
        });

        it('should print a static method', () =>
        {
            const result = staticMethod.toString();

            expect(result).toBe('static create(){}');
        });

        it('should print an async method', () =>
        {
            const result = asyncMethod.toString();

            expect(result).toBe('async load(a){}');
        });

        it('should print a static async private method', () =>
        {
            const result = staticAsyncPrivateMethod.toString();

            expect(result).toBe('static async #fetch(){}');
        });
    });
});
