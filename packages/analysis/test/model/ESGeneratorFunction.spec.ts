
import { describe, expect, it } from 'vitest';

import { ESGeneratorFunction } from '../../src/model';

import { GENERATOR_FUNCTIONS } from './fixtures';

const namedFunction = GENERATOR_FUNCTIONS.NAMED;
const anonymousFunction = GENERATOR_FUNCTIONS.ANONYMOUS;
const asyncFunction = GENERATOR_FUNCTIONS.ASYNC;

describe('model/ESGeneratorFunction', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the generator function with its parameters and body', () =>
        {
            const clone = namedFunction.clone();

            expect(clone).toBeInstanceOf(ESGeneratorFunction);
            expect(clone).not.toBe(namedFunction);
            expect(clone).toEqual(namedFunction);
            expect(clone.parameters[0]).not.toBe(namedFunction.parameters[0]);
            expect(clone.body).not.toBe(namedFunction.body);
        });

        it('should clone the async flag', () =>
        {
            const clone = asyncFunction.clone();

            expect(clone).toBeInstanceOf(ESGeneratorFunction);
            expect(clone.isAsync).toBeTruthy();
        });
    });

    describe('.toString()', () =>
    {
        it('should print a named generator function', () =>
        {
            const result = namedFunction.toString();

            expect(result).toBe('function* numbers(a){ yield a; }');
        });

        it('should print an anonymous generator function', () =>
        {
            const result = anonymousFunction.toString();

            expect(result).toBe('function* (){}');
        });

        it('should print an async generator function', () =>
        {
            const result = asyncFunction.toString();

            expect(result).toBe('async function* numbers(){}');
        });
    });
});
