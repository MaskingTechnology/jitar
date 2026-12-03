
import { describe, expect, it } from 'vitest';

import { ESObjectBindingPattern } from '../../src/model';

import { OBJECT_BINDING_PATTERNS } from './fixtures';

const emptyBinding = OBJECT_BINDING_PATTERNS.EMPTY;
const propertiesBinding = OBJECT_BINDING_PATTERNS.PROPERTIES;

describe('model/ESObjectBindingPattern', () =>
{
    describe('.kind', () =>
    {
        it('should be object', () =>
        {
            expect(emptyBinding.kind).toBe('object');
        });
    });

    describe('.identifiers', () =>
    {
        it('should declare the identifiers of all its properties', () =>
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
        it('should clone the binding with its properties', () =>
        {
            const clone = propertiesBinding.clone();

            expect(clone).toBeInstanceOf(ESObjectBindingPattern);
            expect(clone).not.toBe(propertiesBinding);
            expect(clone).toStrictEqual(propertiesBinding);
            expect(clone.properties).not.toBe(propertiesBinding.properties);
            expect(clone.properties[1]).not.toBe(propertiesBinding.properties[1]);
            expect(clone.properties[2]).not.toBe(propertiesBinding.properties[2]);
        });
    });

    describe('.toString()', () =>
    {
        it('should print an empty binding', () =>
        {
            const result = emptyBinding.toString();

            expect(result).toBe('{}');
        });

        it('should print a binding with shorthand, renamed and rest properties', () =>
        {
            const result = propertiesBinding.toString();

            expect(result).toBe('{name,age:years=42,...rest}');
        });
    });
});
