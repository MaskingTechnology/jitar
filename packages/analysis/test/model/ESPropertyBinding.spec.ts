
import { describe, expect, it } from 'vitest';

import { ESPropertyBinding } from '../../src/model';

import { PROPERTY_BINDINGS } from './fixtures';

const sameBinding = PROPERTY_BINDINGS.SAME;
const renamedBinding = PROPERTY_BINDINGS.RENAMED;

describe('model/ESPropertyBinding', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the binding with its property and identifier', () =>
        {
            const clone = renamedBinding.clone();

            expect(clone).toBeInstanceOf(ESPropertyBinding);
            expect(clone).not.toBe(renamedBinding);
            expect(clone).toStrictEqual(renamedBinding);
        });
    });

    describe('.toString()', () =>
    {
        it('should print only the identifier when it equals the property', () =>
        {
            const result = sameBinding.toString();

            expect(result).toBe('name');
        });

        it('should print the property and identifier when they differ', () =>
        {
            const result = renamedBinding.toString();

            expect(result).toBe('age:years');
        });
    });
});
