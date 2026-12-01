
import { describe, expect, it } from 'vitest';

import { ESArrowFunction } from '../../src/model';

import { ARROW_FUNCTIONS } from './fixtures';

const noParametersFunction = ARROW_FUNCTIONS.NO_PARAMETERS;
const parametersFunction = ARROW_FUNCTIONS.PARAMETERS;
const asyncFunction = ARROW_FUNCTIONS.ASYNC;

describe('model/ESArrowFunction', () =>
{
    describe('.identifier', () =>
    {
        it('should not have an identifier', () =>
        {
            const identifier = parametersFunction.identifier;

            expect(identifier).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the arrow function with its parameters and body', () =>
        {
            const clone = parametersFunction.clone();

            expect(clone).toBeInstanceOf(ESArrowFunction);
            expect(clone).not.toBe(parametersFunction);
            expect(clone).toEqual(parametersFunction);
            expect(clone.parameters[0]).not.toBe(parametersFunction.parameters[0]);
            expect(clone.body).not.toBe(parametersFunction.body);
        });

        it('should clone the async flag', () =>
        {
            const clone = asyncFunction.clone();

            expect(clone).toBeInstanceOf(ESArrowFunction);
            expect(clone.isAsync).toBeTruthy();
        });
    });

    describe('.toString()', () =>
    {
        it('should print an arrow function without parameters', () =>
        {
            const result = noParametersFunction.toString();

            expect(result).toBe('()=>{}');
        });

        it('should print an arrow function with parameters', () =>
        {
            const result = parametersFunction.toString();

            expect(result).toBe('(a, b=1)=>{ return a + b; }');
        });

        it('should print an async arrow function', () =>
        {
            const result = asyncFunction.toString();

            expect(result).toBe('async ({name})=>{}');
        });
    });
});
