
import { describe, expect, it } from 'vitest';

import { ESBindingElement } from '../../src/model';

import { BINDING_ELEMENTS } from './fixtures';

const plainElement = BINDING_ELEMENTS.PLAIN;
const initializedElement = BINDING_ELEMENTS.INITIALIZED;
const restElement = BINDING_ELEMENTS.REST;
const initializedPropertyElement = BINDING_ELEMENTS.INITIALIZED_PROPERTY;

describe('model/ESBindingElement', () =>
{
    describe('.clone()', () =>
    {
        it('should clone an element without initializer', () =>
        {
            const clone = plainElement.clone();

            expect(clone).toBeInstanceOf(ESBindingElement);
            expect(clone).not.toBe(plainElement);
            expect(clone).toStrictEqual(plainElement);
            expect(clone.binding).not.toBe(plainElement.binding);
            expect(clone.initializer).toBeUndefined();
        });

        it('should clone an element with its initializer', () =>
        {
            const clone = initializedElement.clone();

            expect(clone).toStrictEqual(initializedElement);
            expect(clone.binding).not.toBe(initializedElement.binding);
            expect(clone.initializer).not.toBe(initializedElement.initializer);
        });
    });

    describe('.toString()', () =>
    {
        it('should print an element without initializer', () =>
        {
            const result = plainElement.toString();

            expect(result).toBe('a');
        });

        it('should print an element with an unterminated initializer', () =>
        {
            const result = initializedElement.toString();

            expect(result).toBe('b=2');
        });

        it('should print a rest element', () =>
        {
            const result = restElement.toString();

            expect(result).toBe('...rest');
        });

        it('should print a property element with an initializer', () =>
        {
            const result = initializedPropertyElement.toString();

            expect(result).toBe('age:years=42');
        });
    });
});
