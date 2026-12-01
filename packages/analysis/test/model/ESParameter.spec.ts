
import { describe, expect, it } from 'vitest';

import { PARAMETERS } from './fixtures';

const plainParameter = PARAMETERS.PLAIN;
const initializedParameter = PARAMETERS.INITIALIZED;
const destructuredParameter = PARAMETERS.DESTRUCTURED;
const restParameter = PARAMETERS.REST;

describe('model/ESParameter', () =>
{
    describe('.clone()', () =>
    {
        // TODO: Add tests for the type of the clone once BUG-17 is fixed

        it('should clone the parameter with its binding and initializer', () =>
        {
            const clone = initializedParameter.clone();

            expect(clone).not.toBe(initializedParameter);
            expect(clone).toEqual(initializedParameter);
            expect(clone.binding).not.toBe(initializedParameter.binding);
            expect(clone.initializer).not.toBe(initializedParameter.initializer);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a plain parameter', () =>
        {
            const result = plainParameter.toString();

            expect(result).toBe('a');
        });

        it('should print a parameter with a default value', () =>
        {
            const result = initializedParameter.toString();

            expect(result).toBe('b=1');
        });

        it('should print a destructured parameter', () =>
        {
            const result = destructuredParameter.toString();

            expect(result).toBe('{name}');
        });

        it('should print a rest parameter', () =>
        {
            const result = restParameter.toString();

            expect(result).toBe('...rest');
        });
    });
});
