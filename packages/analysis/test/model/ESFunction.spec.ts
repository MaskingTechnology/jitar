
import { describe, expect, it } from 'vitest';

import { ESArrowFunction, ESFunction, ESGeneratorFunction } from '../../src/model';

import { FUNCTIONS } from './fixtures';

const namedFunction = FUNCTIONS.NAMED;
const anonymousFunction = FUNCTIONS.ANONYMOUS;
const asyncFunction = FUNCTIONS.ASYNC;

describe('model/ESFunction', () =>
{
    describe('.is(identifier)', () =>
    {
        it('should match its own identifier', () =>
        {
            const result = namedFunction.is('sum');

            expect(result).toBeTruthy();
        });

        it('should not match another identifier', () =>
        {
            const result = namedFunction.is('other');

            expect(result).toBeFalsy();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the function with its parameters and body', () =>
        {
            const clone = namedFunction.clone();

            expect(clone).toBeInstanceOf(ESFunction);
            expect(clone).not.toBeInstanceOf(ESArrowFunction);
            expect(clone).not.toBeInstanceOf(ESGeneratorFunction);
            expect(clone).not.toBe(namedFunction);
            expect(clone).toEqual(namedFunction);
            expect(clone.parameters[0]).not.toBe(namedFunction.parameters[0]);
            expect(clone.body).not.toBe(namedFunction.body);
        });

        it('should clone the async flag', () =>
        {
            const clone = asyncFunction.clone();

            expect(clone.isAsync).toBeTruthy();
        });
    });

    describe('.toString()', () =>
    {
        it('should print a named function with parameters', () =>
        {
            const result = namedFunction.toString();

            expect(result).toBe('function sum(a,b=1){ return a + b; }');
        });

        it('should print an anonymous function', () =>
        {
            const result = anonymousFunction.toString();

            expect(result).toBe('function(){}');
        });

        it('should print an async function', () =>
        {
            const result = asyncFunction.toString();

            expect(result).toBe('async function load(...rest){}');
        });
    });
});
