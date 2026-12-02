
import { describe, expect, it } from 'vitest';

import { ESExport } from '../../src/model';

import { EXPORTS } from './fixtures';

const namedExport = EXPORTS.NAMED;
const defaultExport = EXPORTS.DEFAULT;
const reExport = EXPORTS.RE_EXPORT;
const namespaceExport = EXPORTS.NAMESPACE;
const namedNamespaceExport = EXPORTS.NAMED_NAMESPACE;

describe('model/ESExport', () =>
{
    describe('.hasSpecifier(exported)', () =>
    {
        it('should have a specifier by its exported name', () =>
        {
            expect(namedExport.hasSpecifier('a')).toBeTruthy();
            expect(defaultExport.hasSpecifier('default')).toBeTruthy();
            expect(namedNamespaceExport.hasSpecifier('all')).toBeTruthy();
        });

        it('should not have a renamed specifier by its local name', () =>
        {
            const result = defaultExport.hasSpecifier('sum');

            expect(result).toBeFalsy();
        });
    });

    describe('.getSpecifier(exported)', () =>
    {
        it('should get a renamed specifier by its exported name', () =>
        {
            const specifier = namedExport.getSpecifier('c');

            expect(specifier?.kind).toBe('named');
            expect(specifier?.local).toBe('b');
            expect(specifier?.exported).toBe('c');
        });

        it('should not get a non-existing specifier', () =>
        {
            const specifier = namedExport.getSpecifier('nonExisting');

            expect(specifier).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the export with its specifiers', () =>
        {
            const clone = namedExport.clone();

            expect(clone).toBeInstanceOf(ESExport);
            expect(clone).not.toBe(namedExport);
            expect(clone).toStrictEqual(namedExport);
            expect(clone.specifiers[0]).not.toBe(namedExport.specifiers[0]);
        });

        it('should clone the source of a re-export', () =>
        {
            const clone = reExport.clone();

            expect(clone.from).toBe('./module.js');
        });
    });

    describe('.toString()', () =>
    {
        it('should print named and renamed specifiers', () =>
        {
            const result = namedExport.toString();

            expect(result).toBe('export {a,b as c};');
        });

        it('should print a default export as a renamed specifier', () =>
        {
            const result = defaultExport.toString();

            expect(result).toBe('export {sum as default};');
        });

        it('should print a re-export', () =>
        {
            const result = reExport.toString();

            expect(result).toBe('export {a} from \'./module.js\';');
        });

        it('should print a namespace re-export without braces', () =>
        {
            const result = namespaceExport.toString();

            expect(result).toBe('export * from \'./module.js\';');
        });

        it('should print a named namespace re-export', () =>
        {
            const result = namedNamespaceExport.toString();

            expect(result).toBe('export * as all from \'./module.js\';');
        });
    });
});
