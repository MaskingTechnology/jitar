
import { describe, expect, it } from 'vitest';

import { ESImport } from '../../src/model';

import { IMPORTS } from './fixtures';

const sideEffectImport = IMPORTS.SIDE_EFFECT;
const namedImport = IMPORTS.NAMED;
const defaultImport = IMPORTS.DEFAULT;
const namedDefaultImport = IMPORTS.NAMED_DEFAULT;
const namespaceImport = IMPORTS.NAMESPACE;
const defaultAndNamespaceImport = IMPORTS.DEFAULT_AND_NAMESPACE;
const defaultAndNamedImport = IMPORTS.DEFAULT_AND_NAMED;

describe('model/ESImport', () =>
{
    describe('.hasSpecifier(local)', () =>
    {
        it('should have a specifier by its local name', () =>
        {
            expect(namedImport.hasSpecifier('a')).toBeTruthy();
            expect(namedImport.hasSpecifier('c')).toBeTruthy();
            expect(namespaceImport.hasSpecifier('all')).toBeTruthy();
        });

        it('should not have a renamed specifier by its imported name', () =>
        {
            const result = namedImport.hasSpecifier('b');

            expect(result).toBeFalsy();
        });
    });

    describe('.getSpecifier(local)', () =>
    {
        it('should get a default specifier by its local name', () =>
        {
            const specifier = defaultImport.getSpecifier('Person');

            expect(specifier?.kind).toBe('default');
            expect(specifier?.imported).toBe('default');
            expect(specifier?.local).toBe('Person');
        });

        it('should not get a non-existing specifier', () =>
        {
            const specifier = namedImport.getSpecifier('nonExisting');

            expect(specifier).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the import with its specifiers', () =>
        {
            const clone = namedImport.clone();

            expect(clone).toBeInstanceOf(ESImport);
            expect(clone).not.toBe(namedImport);
            expect(clone).toStrictEqual(namedImport);
            expect(clone.specifiers[0]).not.toBe(namedImport.specifiers[0]);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a side effect import', () =>
        {
            const result = sideEffectImport.toString();

            expect(result).toBe('import \'./polyfill.js\';');
        });

        it('should print named and renamed specifiers', () =>
        {
            const result = namedImport.toString();

            expect(result).toBe('import {a,b as c} from \'./module.js\';');
        });

        it('should print a default import without braces', () =>
        {
            const result = defaultImport.toString();

            expect(result).toBe('import Person from \'./Person.js\';');
        });

        it('should print a named default import within braces', () =>
        {
            const result = namedDefaultImport.toString();

            expect(result).toBe('import {default as Person} from \'./Person.js\';');
        });

        it('should print a namespace import without braces', () =>
        {
            const result = namespaceImport.toString();

            expect(result).toBe('import * as all from \'./module.js\';');
        });

        it('should print a default import combined with a namespace import', () =>
        {
            const result = defaultAndNamespaceImport.toString();

            expect(result).toBe('import Person,* as all from \'./module.js\';');
        });

        it('should print a default import before named imports', () =>
        {
            const result = defaultAndNamedImport.toString();

            expect(result).toBe('import Person,{a} from \'./module.js\';');
        });
    });
});
