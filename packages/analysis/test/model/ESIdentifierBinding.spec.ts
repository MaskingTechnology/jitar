
import { describe, expect, it } from 'vitest';

import { ESIdentifierBinding } from '../../src/model';

import { IDENTIFIER_BINDINGS } from './fixtures';

const plainBinding = IDENTIFIER_BINDINGS.PLAIN;

describe('model/ESIdentifierBinding', () =>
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

            expect(clone).toBeInstanceOf(ESIdentifierBinding);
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
