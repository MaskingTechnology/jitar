
import { describe, expect, it } from 'vitest';

import { ESArrayBinding, ESRestBinding } from '../../src/model';

import { REST_BINDINGS } from './fixtures';

const identifierBinding = REST_BINDINGS.IDENTIFIER;
const patternBinding = REST_BINDINGS.PATTERN;

describe('model/ESRestBinding', () =>
{
    describe('.kind', () =>
    {
        it('should be rest', () =>
        {
            expect(identifierBinding.kind).toBe('rest');
        });
    });

    describe('.identifiers', () =>
    {
        it('should declare the identifier of its argument', () =>
        {
            expect(identifierBinding.identifiers).toEqual(['rest']);
        });

        it('should declare the identifiers of a pattern argument', () =>
        {
            expect(patternBinding.identifiers).toEqual(['first', 'second']);
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the binding with its argument', () =>
        {
            const clone = patternBinding.clone();

            expect(clone).toBeInstanceOf(ESRestBinding);
            expect(clone).not.toBe(patternBinding);
            expect(clone).toStrictEqual(patternBinding);
            expect(clone.argument).toBeInstanceOf(ESArrayBinding);
            expect(clone.argument).not.toBe(patternBinding.argument);
        });
    });

    describe('.toString()', () =>
    {
        it('should print an identifier argument with the spread operator', () =>
        {
            const result = identifierBinding.toString();

            expect(result).toBe('...rest');
        });

        it('should print a pattern argument with the spread operator', () =>
        {
            const result = patternBinding.toString();

            expect(result).toBe('...[first,second]');
        });
    });
});
