
import { describe, expect, it } from 'vitest';

import { ESGetter } from '../../src/model';

import { GETTERS } from './fixtures';

const publicGetter = GETTERS.PUBLIC;
const privateGetter = GETTERS.PRIVATE;
const staticGetter = GETTERS.STATIC;

describe('model/ESGetter', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the getter with its body', () =>
        {
            const clone = staticGetter.clone();

            expect(clone).toBeInstanceOf(ESGetter);
            expect(clone).not.toBe(staticGetter);
            expect(clone).toStrictEqual(staticGetter);
            expect(clone.body).not.toBe(staticGetter.body);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a public getter', () =>
        {
            const result = publicGetter.toString();

            expect(result).toBe('get name(){ return this.#name; }');
        });

        it('should print a private getter', () =>
        {
            const result = privateGetter.toString();

            expect(result).toBe('get #name(){ return this.#value; }');
        });

        it('should print a static getter', () =>
        {
            const result = staticGetter.toString();

            expect(result).toBe('static get count(){ return 0; }');
        });
    });
});
