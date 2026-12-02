
import { describe, expect, it } from 'vitest';

import { ESObjectBinding } from '../../src/model';

import { OBJECT_BINDINGS } from './fixtures';

const emptyBinding = OBJECT_BINDINGS.EMPTY;
const propertiesBinding = OBJECT_BINDINGS.PROPERTIES;

describe('model/ESObjectBinding', () =>
{
    describe('.identifiers', () =>
    {
        it('should declare the identifiers of all its elements', () =>
        {
            expect(propertiesBinding.identifiers).toEqual(['name', 'years', 'rest']);
        });

        it('should declare no identifiers when empty', () =>
        {
            expect(emptyBinding.identifiers).toEqual([]);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the binding with its elements', () =>
        {
            const clone = propertiesBinding.clone();

            expect(clone).toBeInstanceOf(ESObjectBinding);
            expect(clone).not.toBe(propertiesBinding);
            expect(clone).toStrictEqual(propertiesBinding);
            expect(clone.elements).not.toBe(propertiesBinding.elements);
            expect(clone.elements[1]).not.toBe(propertiesBinding.elements[1]);
            expect(clone.elements[1].binding).not.toBe(propertiesBinding.elements[1].binding);
        });
    });

    describe('.toString()', () =>
    {
        it('should print an empty binding', () =>
        {
            const result = emptyBinding.toString();

            expect(result).toBe('{}');
        });

        it('should print a binding with plain, renamed and rest properties', () =>
        {
            const result = propertiesBinding.toString();

            expect(result).toBe('{name,age:years=42,...rest}');
        });
    });
});
