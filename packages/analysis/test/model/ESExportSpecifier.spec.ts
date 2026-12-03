
import { describe, expect, it } from 'vitest';

import { ESExportSpecifier } from '../../src/model';

import { EXPORT_SPECIFIERS } from './fixtures';

describe('model/ESExportSpecifier', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the specifier with its kind and names', () =>
        {
            const specifier = EXPORT_SPECIFIERS.RENAMED;
            const clone = specifier.clone();

            expect(clone).toBeInstanceOf(ESExportSpecifier);
            expect(clone).not.toBe(specifier);
            expect(clone).toStrictEqual(specifier);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a named specifier', () =>
        {
            expect(EXPORT_SPECIFIERS.NAMED.toString()).toBe('a');
            expect(EXPORT_SPECIFIERS.RENAMED.toString()).toBe('b as c');
            expect(EXPORT_SPECIFIERS.DEFAULT.toString()).toBe('sum as default');
        });

        it('should print a namespace specifier with and without a name', () =>
        {
            expect(EXPORT_SPECIFIERS.NAMESPACE.toString()).toBe('*');
            expect(EXPORT_SPECIFIERS.NAMED_NAMESPACE.toString()).toBe('* as all');
        });
    });
});
