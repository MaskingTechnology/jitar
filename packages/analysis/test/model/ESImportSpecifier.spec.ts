
import { describe, expect, it } from 'vitest';

import { ESImportSpecifier } from '../../src/model';

import { IMPORT_SPECIFIERS } from './fixtures';

describe('model/ESImportSpecifier', () =>
{
    describe('.imported', () =>
    {
        it('should be the default name for a default import', () =>
        {
            expect(IMPORT_SPECIFIERS.DEFAULT.imported).toBe('default');
        });

        it('should be undefined for a namespace import', () =>
        {
            expect(IMPORT_SPECIFIERS.NAMESPACE.imported).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the specifier with its kind and names', () =>
        {
            const specifier = IMPORT_SPECIFIERS.RENAMED;
            const clone = specifier.clone();

            expect(clone).toBeInstanceOf(ESImportSpecifier);
            expect(clone).not.toBe(specifier);
            expect(clone).toStrictEqual(specifier);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a named specifier', () =>
        {
            expect(IMPORT_SPECIFIERS.NAMED.toString()).toBe('a');
            expect(IMPORT_SPECIFIERS.RENAMED.toString()).toBe('b as c');
            expect(IMPORT_SPECIFIERS.NAMED_DEFAULT.toString()).toBe('default as Person');
        });

        it('should print a default specifier as its local name', () =>
        {
            expect(IMPORT_SPECIFIERS.DEFAULT.toString()).toBe('Person');
        });

        it('should print a namespace specifier', () =>
        {
            expect(IMPORT_SPECIFIERS.NAMESPACE.toString()).toBe('* as all');
        });
    });
});
