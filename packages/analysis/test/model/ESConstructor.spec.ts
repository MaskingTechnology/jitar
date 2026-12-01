
import { describe, expect, it } from 'vitest';

import { ESConstructor } from '../../src/model';

import { CONSTRUCTORS } from './fixtures';

const emptyConstructor = CONSTRUCTORS.EMPTY;
const parametersConstructor = CONSTRUCTORS.PARAMETERS;

describe('model/ESConstructor', () =>
{
    describe('.identifier', () =>
    {
        it('should be a public instance member named constructor', () =>
        {
            const identifier = emptyConstructor.identifier;

            expect(identifier).toBe('constructor');
            expect(emptyConstructor.visibility).toBe('public');
            expect(emptyConstructor.location).toBe('instance');
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the constructor with its parameters and body', () =>
        {
            const clone = parametersConstructor.clone();

            expect(clone).toBeInstanceOf(ESConstructor);
            expect(clone).not.toBe(parametersConstructor);
            expect(clone).toEqual(parametersConstructor);
            expect(clone.parameters).toHaveLength(2);
            expect(clone.parameters[0]).not.toBe(parametersConstructor.parameters[0]);
            expect(clone.body).not.toBe(parametersConstructor.body);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a constructor without parameters', () =>
        {
            const result = emptyConstructor.toString();

            expect(result).toBe('constructor() {}');
        });

        it('should print a constructor with parameters', () =>
        {
            const result = parametersConstructor.toString();

            expect(result).toBe('constructor(a,b=1) { this.a = a; }');
        });
    });
});
