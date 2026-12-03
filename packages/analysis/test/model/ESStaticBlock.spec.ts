
import { describe, expect, it } from 'vitest';

import { ESStaticBlock } from '../../src/model';

import { STATIC_BLOCKS } from './fixtures';

const emptyStaticBlock = STATIC_BLOCKS.EMPTY;
const initializingStaticBlock = STATIC_BLOCKS.INITIALIZING;

describe('model/ESStaticBlock', () =>
{
    describe('.key', () =>
    {
        it('should be a public static element without a name', () =>
        {
            expect(emptyStaticBlock.key).toBe('');
            expect(emptyStaticBlock.isPrivate).toBe(false);
            expect(emptyStaticBlock.isStatic).toBe(true);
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
