
import { describe, expect, it } from 'vitest';

import { ESArrayBinding, ESObjectBinding } from '../../src/model';

import { ARRAY_BINDINGS } from './fixtures';

const emptyBinding = ARRAY_BINDINGS.EMPTY;
const elementsBinding = ARRAY_BINDINGS.ELEMENTS;
const nestedBinding = ARRAY_BINDINGS.NESTED;

describe('model/ESArrayBinding', () =>
{
    describe('.identifiers', () =>
    {
        it('should declare the identifiers of all its elements', () =>
        {
            expect(elementsBinding.identifiers).toEqual(['a', 'b', 'rest']);
            expect(emptyBinding.identifiers).toEqual([]);
        });

        it('should declare the identifiers of nested bindings', () =>
        {
            expect(nestedBinding.identifiers).toEqual(['name', 'a']);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the binding with its elements', () =>
        {
            const clone = elementsBinding.clone();

            expect(clone).toBeInstanceOf(ESArrayBinding);
            expect(clone).not.toBe(elementsBinding);
            expect(clone).toStrictEqual(elementsBinding);
            expect(clone.elements).not.toBe(elementsBinding.elements);
            expect(clone.elements[0]).not.toBe(elementsBinding.elements[0]);
        });

        it('should clone nested bindings', () =>
        {
            const clone = nestedBinding.clone();

            expect(clone).toStrictEqual(nestedBinding);
            expect(clone.elements[0].binding).toBeInstanceOf(ESObjectBinding);
            expect(clone.elements[0].binding).not.toBe(nestedBinding.elements[0].binding);
        });
    });

    describe('.toString()', () =>
    {
        it('should print an empty binding', () =>
        {
            const result = emptyBinding.toString();

            expect(result).toBe('[]');
        });

        it('should print a binding with plain, initialized and rest elements', () =>
        {
            const result = elementsBinding.toString();

            expect(result).toBe('[a,b=2,...rest]');
        });

        it('should print a binding with a nested object binding', () =>
        {
            const result = nestedBinding.toString();

            expect(result).toBe('[{name},a]');
        });
    });
});
