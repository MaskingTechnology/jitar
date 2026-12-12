
import { describe, expect, it } from 'vitest';

import { ESBindingProperty, ESObjectBindingPattern } from '../../src/model';

import { BINDING_PROPERTIES } from './fixtures';

const shorthandProperty = BINDING_PROPERTIES.SHORTHAND;
const initializedShorthandProperty = BINDING_PROPERTIES.INITIALIZED_SHORTHAND;
const renamedProperty = BINDING_PROPERTIES.RENAMED;
const initializedRenamedProperty = BINDING_PROPERTIES.INITIALIZED_RENAMED;
const nestedProperty = BINDING_PROPERTIES.NESTED;

describe('model/ESBindingProperty', () =>
{
    describe('.identifiers', () =>
    {
        it('should declare the bound variable, not the key', () =>
        {
            expect(shorthandProperty.identifiers).toEqual(['name']);
            expect(renamedProperty.identifiers).toEqual(['years']);
        });

        it('should declare the identifiers of a nested binding', () =>
        {
            expect(nestedProperty.identifiers).toEqual(['city']);
        });
    });

    describe('.isShorthand', () =>
    {
        it('should be shorthand when the value is bound to a variable named after the key', () =>
        {
            expect(shorthandProperty.isShorthand).toBe(true);
            expect(initializedShorthandProperty.isShorthand).toBe(true);
        });

        it('should not be shorthand for renamed and nested properties', () =>
        {
            expect(renamedProperty.isShorthand).toBe(false);
            expect(nestedProperty.isShorthand).toBe(false);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the property with its value', () =>
        {
            const clone = initializedRenamedProperty.clone();

            expect(clone).toBeInstanceOf(ESBindingProperty);
            expect(clone).not.toBe(initializedRenamedProperty);
            expect(clone).toStrictEqual(initializedRenamedProperty);
            expect(clone.value).not.toBe(initializedRenamedProperty.value);
        });

        it('should clone a nested binding', () =>
        {
            const clone = nestedProperty.clone();

            expect(clone).toStrictEqual(nestedProperty);
            expect(clone.value.binding).toBeInstanceOf(ESObjectBindingPattern);
            expect(clone.value.binding).not.toBe(nestedProperty.value.binding);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a shorthand property without its key', () =>
        {
            expect(shorthandProperty.toString()).toBe('name');
            expect(initializedShorthandProperty.toString()).toBe('name=\'Peter\'');
        });

        it('should print a renamed property with its key and value', () =>
        {
            expect(renamedProperty.toString()).toBe('age:years');
            expect(initializedRenamedProperty.toString()).toBe('age:years=42');
        });

        it('should print a nested property with its key and pattern', () =>
        {
            const result = nestedProperty.toString();

            expect(result).toBe('address:{city}');
        });
    });
});
