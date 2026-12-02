
import { describe, expect, it } from 'vitest';

import { ESBindingIdentifier } from '../../src/model';

import { BINDING_IDENTIFIERS } from './fixtures';

const plainBinding = BINDING_IDENTIFIERS.PLAIN;

describe('model/ESBindingIdentifier', () =>
{
    describe('.kind', () =>
    {
        it('should be identifier', () =>
        {
            expect(plainBinding.kind).toBe('identifier');
        });
    });

    describe('.identifiers', () =>
    {
        it('should declare its identifier', () =>
        {
            expect(plainBinding.identifiers).toEqual(['name']);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the binding', () =>
        {
            const clone = plainBinding.clone();

            expect(clone).toBeInstanceOf(ESBindingIdentifier);
            expect(clone).not.toBe(plainBinding);
            expect(clone).toStrictEqual(plainBinding);
        });
    });

    describe('.toString()', () =>
    {
        it('should print the identifier', () =>
        {
            const result = plainBinding.toString();

            expect(result).toBe('name');
        });
    });
});
