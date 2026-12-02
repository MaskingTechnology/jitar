
import { describe, expect, it } from 'vitest';

import { ESIdentifierBinding } from '../../src/model';

import { IDENTIFIER_BINDINGS } from './fixtures';

const plainBinding = IDENTIFIER_BINDINGS.PLAIN;
const restBinding = IDENTIFIER_BINDINGS.REST;

describe('model/ESIdentifierBinding', () =>
{
    describe('.identifiers', () =>
    {
        it('should declare its identifier', () =>
        {
            expect(plainBinding.identifiers).toEqual(['name']);
            expect(restBinding.identifiers).toEqual(['rest']);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone a plain binding', () =>
        {
            const clone = plainBinding.clone();

            expect(clone).toBeInstanceOf(ESIdentifierBinding);
            expect(clone).not.toBe(plainBinding);
            expect(clone).toStrictEqual(plainBinding);
        });

        it('should clone a rest binding', () =>
        {
            const clone = restBinding.clone();

            expect(clone).not.toBe(restBinding);
            expect(clone.identifier).toEqual('rest');
            expect(clone.isRest).toBeTruthy();
        });
    });

    describe('.toString()', () =>
    {
        it('should print a plain binding', () =>
        {
            const result = plainBinding.toString();

            expect(result).toBe('name');
        });

        it('should print a rest binding', () =>
        {
            const result = restBinding.toString();

            expect(result).toBe('...rest');
        });
    });
});
