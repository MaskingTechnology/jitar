
import { describe, expect, it } from 'vitest';

import { ESImport } from '../../src/model';

import { IMPORTS } from './fixtures';

const sideEffectImport = IMPORTS.SIDE_EFFECT;
const namedImport = IMPORTS.NAMED;
const defaultImport = IMPORTS.DEFAULT;
const namespaceImport = IMPORTS.NAMESPACE;
const defaultAndNamespaceImport = IMPORTS.DEFAULT_AND_NAMESPACE;

describe('model/ESImport', () =>
{
    describe('.hasMember(identifier)', () =>
    {
        it('should have a member by its identifier', () =>
        {
            const result = namedImport.hasMember('a');

            expect(result).toBeTruthy();
        });

        it('should have an aliased member by its alias', () =>
        {
            const result = namedImport.hasMember('c');

            expect(result).toBeTruthy();
        });

        it('should not have an aliased member by its identifier', () =>
        {
            const result = namedImport.hasMember('b');

            expect(result).toBeFalsy();
        });
    });

    describe('.getMember(identifier)', () =>
    {
        it('should get a member by its alias', () =>
        {
            const member = defaultImport.getMember('Person');

            expect(member?.identifier).toBe('default');
            expect(member?.alias).toBe('Person');
        });

        it('should not get a non-existing member', () =>
        {
            const member = namedImport.getMember('nonExisting');

            expect(member).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the import with its members', () =>
        {
            const clone = namedImport.clone();

            expect(clone).toBeInstanceOf(ESImport);
            expect(clone).not.toBe(namedImport);
            expect(clone).toStrictEqual(namedImport);
            expect(clone.members[0]).not.toBe(namedImport.members[0]);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a side effect import', () =>
        {
            const result = sideEffectImport.toString();

            expect(result).toBe('import \'./polyfill.js\';');
        });

        it('should print named and aliased members', () =>
        {
            const result = namedImport.toString();

            expect(result).toBe('import {a,b as c} from \'./module.js\';');
        });

        it('should print a default member as an aliased member', () =>
        {
            const result = defaultImport.toString();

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
    });
});
