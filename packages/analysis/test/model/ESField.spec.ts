
import { describe, expect, it } from 'vitest';

import { ESField } from '../../src/model';

import { FIELDS } from './fixtures';

const publicField = FIELDS.PUBLIC;
const privateField = FIELDS.PRIVATE;
const staticField = FIELDS.STATIC;
const privateStaticField = FIELDS.PRIVATE_STATIC;
const initializedField = FIELDS.INITIALIZED;

describe('model/ESField', () =>
{
    describe('.is(identifier)', () =>
    {
        it('should match its own identifier', () =>
        {
            const result = publicField.is('name');

            expect(result).toBeTruthy();
        });

        it('should not match another identifier', () =>
        {
            const result = publicField.is('other');

            expect(result).toBeFalsy();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the field with its initializer', () =>
        {
            const clone = staticField.clone();

            expect(clone).toBeInstanceOf(ESField);
            expect(clone).not.toBe(staticField);
            expect(clone).toStrictEqual(staticField);
            expect(clone.initializer).not.toBe(staticField.initializer);
        });

        it('should clone a field without initializer', () =>
        {
            const clone = privateField.clone();

            expect(clone).toStrictEqual(privateField);
            expect(clone.initializer).toBeUndefined();
        });
    });

    describe('.toString()', () =>
    {
        // TODO: Add tests for initializers ending with '}' (objects, arrow functions) once BUG-03 is fixed

        it('should print a public field without initializer', () =>
        {
            const result = publicField.toString();

            expect(result).toBe('name;');
        });

        it('should print a private field', () =>
        {
            const result = privateField.toString();

            expect(result).toBe('#secret;');
        });

        it('should print a static field', () =>
        {
            const result = staticField.toString();

            expect(result).toBe('static count=0;');
        });

        it('should print a private static field', () =>
        {
            const result = privateStaticField.toString();

            expect(result).toBe('static #instances=[];');
        });

        it('should print a field with an initializer', () =>
        {
            const result = initializedField.toString();

            expect(result).toBe('name="Peter";');
        });
    });
});
