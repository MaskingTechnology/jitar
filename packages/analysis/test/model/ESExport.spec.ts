
import { describe, expect, it } from 'vitest';

import { ESExport } from '../../src/model';

import { EXPORTS } from './fixtures';

const namedExport = EXPORTS.NAMED;
const defaultExport = EXPORTS.DEFAULT;
const reExport = EXPORTS.RE_EXPORT;
const namespaceExport = EXPORTS.NAMESPACE;
const aliasedNamespaceExport = EXPORTS.ALIASED_NAMESPACE;

describe('model/ESExport', () =>
{
    describe('.hasMember(identifier)', () =>
    {
        it('should have a member by its identifier', () =>
        {
            const result = namedExport.hasMember('a');

            expect(result).toBeTruthy();
        });

        it('should have an aliased member by its alias', () =>
        {
            const result = defaultExport.hasMember('default');

            expect(result).toBeTruthy();
        });

        it('should not have an aliased member by its identifier', () =>
        {
            const result = defaultExport.hasMember('sum');

            expect(result).toBeFalsy();
        });
    });

    describe('.getMember(identifier)', () =>
    {
        it('should get a member by its alias', () =>
        {
            const member = namedExport.getMember('c');

            expect(member?.identifier).toBe('b');
            expect(member?.alias).toBe('c');
        });

        it('should not get a non-existing member', () =>
        {
            const member = namedExport.getMember('nonExisting');

            expect(member).toBeUndefined();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the export with its members', () =>
        {
            const clone = namedExport.clone();

            expect(clone).toBeInstanceOf(ESExport);
            expect(clone).not.toBe(namedExport);
            expect(clone).toStrictEqual(namedExport);
            expect(clone.members[0]).not.toBe(namedExport.members[0]);
        });

        it('should clone the source of a re-export', () =>
        {
            const clone = reExport.clone();

            expect(clone.from).toBe('./module.js');
        });
    });

    describe('.toString()', () =>
    {
        it('should print named and aliased members', () =>
        {
            const result = namedExport.toString();

            expect(result).toBe('export {a,b as c};');
        });

        it('should print a default export as an aliased member', () =>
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

        it('should print an aliased namespace re-export', () =>
        {
            const result = aliasedNamespaceExport.toString();

            expect(result).toBe('export * as all from \'./module.js\';');
        });
    });
});
