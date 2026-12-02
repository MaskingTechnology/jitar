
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
        it('should print a static generator method', () =>
        {
            const result = GENERATOR_METHODS.STATIC.toString();

            expect(result).toBe('static *numbers(){}');
        });

        it('should print a private generator method', () =>
        {
            const result = GENERATOR_METHODS.PRIVATE.toString();

            expect(result).toBe('*#numbers(){}');
        });

        it('should print a static private async generator method', () =>
        {
            const result = GENERATOR_METHODS.STATIC_PRIVATE_ASYNC.toString();

            expect(result).toBe('static async *#numbers(){}');
        });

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
