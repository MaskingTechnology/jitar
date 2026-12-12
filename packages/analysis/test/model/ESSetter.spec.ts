
import { describe, expect, it } from 'vitest';

import { ESSetter } from '../../src/model';

import { SETTERS } from './fixtures';

const publicSetter = SETTERS.PUBLIC;
const privateSetter = SETTERS.PRIVATE;
const staticSetter = SETTERS.STATIC;

describe('model/ESSetter', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the setter with its parameter and body', () =>
        {
            const clone = publicSetter.clone();

            expect(clone).toBeInstanceOf(ESSetter);
            expect(clone).not.toBe(publicSetter);
            expect(clone).toEqual(publicSetter);
            expect(clone.parameter).not.toBe(publicSetter.parameter);
            expect(clone.body).not.toBe(publicSetter.body);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a public setter', () =>
        {
            const result = publicSetter.toString();

            expect(result).toBe('set name(value){ this.#name = value; }');
        });

        it('should print a private setter', () =>
        {
            const result = privateSetter.toString();

            expect(result).toBe('set #name(value){ this.#value = value; }');
        });

        it('should print a static setter', () =>
        {
            const result = staticSetter.toString();

            expect(result).toBe('static set count(value){ }');
        });
    });
});
