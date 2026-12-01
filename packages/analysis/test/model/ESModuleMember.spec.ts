
import { describe, expect, it } from 'vitest';

import { ESModuleMember } from '../../src/model';

import { MODULE_MEMBERS } from './fixtures';

const plainMember = MODULE_MEMBERS.PLAIN;
const aliasedMember = MODULE_MEMBERS.ALIASED;

describe('model/ESModuleMember', () =>
{
    describe('.is(identifier)', () =>
    {
        it('should match the identifier of a member without alias', () =>
        {
            const result = plainMember.is('name');

            expect(result).toBeTruthy();
        });

        it('should match the alias of an aliased member', () =>
        {
            const result = aliasedMember.is('alias');

            expect(result).toBeTruthy();
        });

        it('should not match the identifier of an aliased member', () =>
        {
            const result = aliasedMember.is('name');

            expect(result).toBeFalsy();
        });

        it('should not match another identifier', () =>
        {
            const result = plainMember.is('other');

            expect(result).toBeFalsy();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the member with its identifier and alias', () =>
        {
            const clone = aliasedMember.clone();

            expect(clone).toBeInstanceOf(ESModuleMember);
            expect(clone).not.toBe(aliasedMember);
            expect(clone).toStrictEqual(aliasedMember);
        });
    });

    describe('.toString()', () =>
    {
        it('should print a member without alias', () =>
        {
            const result = plainMember.toString();

            expect(result).toBe('name');
        });

        it('should print a member with alias', () =>
        {
            const result = aliasedMember.toString();

            expect(result).toBe('name as alias');
        });
    });
});
