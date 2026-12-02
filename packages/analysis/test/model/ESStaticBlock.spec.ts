
import { describe, expect, it } from 'vitest';

import { ESStaticBlock } from '../../src/model';

import { STATIC_BLOCKS } from './fixtures';

const emptyStaticBlock = STATIC_BLOCKS.EMPTY;
const initializingStaticBlock = STATIC_BLOCKS.INITIALIZING;

describe('model/ESStaticBlock', () =>
{
    describe('.identifier', () =>
    {
        it('should be a public static member without a name', () =>
        {
            expect(emptyStaticBlock.identifier).toBe('');
            expect(emptyStaticBlock.visibility).toBe('public');
            expect(emptyStaticBlock.location).toBe('static');
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the static block with its body', () =>
        {
            const clone = initializingStaticBlock.clone();

            expect(clone).toBeInstanceOf(ESStaticBlock);
            expect(clone).not.toBe(initializingStaticBlock);
            expect(clone).toEqual(initializingStaticBlock);
            expect(clone.body).not.toBe(initializingStaticBlock.body);
        });
    });

    describe('.toString()', () =>
    {
        it('should print an empty static block', () =>
        {
            const result = emptyStaticBlock.toString();

            expect(result).toBe('static {}');
        });

        it('should print a static block with a body', () =>
        {
            const result = initializingStaticBlock.toString();

            expect(result).toBe('static { Name.count = 0; }');
        });
    });
});
