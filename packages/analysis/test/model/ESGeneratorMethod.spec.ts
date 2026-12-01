
import { describe, expect, it } from 'vitest';

import { ESGeneratorMethod } from '../../src/model';

import { GENERATOR_METHODS } from './fixtures';

const publicGeneratorMethod = GENERATOR_METHODS.PUBLIC;
const asyncGeneratorMethod = GENERATOR_METHODS.ASYNC;

describe('model/ESGeneratorMethod', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the generator method with its parameters and body', () =>
        {
            const clone = publicGeneratorMethod.clone();

            expect(clone).toBeInstanceOf(ESGeneratorMethod);
            expect(clone).not.toBe(publicGeneratorMethod);
            expect(clone).toEqual(publicGeneratorMethod);
            expect(clone.parameters[0]).not.toBe(publicGeneratorMethod.parameters[0]);
            expect(clone.body).not.toBe(publicGeneratorMethod.body);
        });

        it('should clone the async flag', () =>
        {
            const clone = asyncGeneratorMethod.clone();

            expect(clone).toBeInstanceOf(ESGeneratorMethod);
            expect(clone.isAsync).toBeTruthy();
        });
    });

    describe('.toString()', () =>
    {
        // TODO: Add tests for static and private generator methods once BUG-11 is fixed

        it('should print a generator method', () =>
        {
            const result = publicGeneratorMethod.toString();

            expect(result).toBe('*numbers(a){ yield a; }');
        });

        it('should print an async generator method', () =>
        {
            const result = asyncGeneratorMethod.toString();

            expect(result).toBe('async *numbers(){}');
        });
    });
});
