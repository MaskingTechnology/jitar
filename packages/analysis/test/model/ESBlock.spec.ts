
import { describe, expect, it } from 'vitest';

import { ESBlock } from '../../src/model';

import { BLOCKS } from './fixtures';

const emptyBlock = BLOCKS.EMPTY;
const returnBlock = BLOCKS.RETURN;

describe('model/ESBlock', () =>
{
    describe('.clone()', () =>
    {
        it('should clone the block with its code', () =>
        {
            const clone = returnBlock.clone();

            expect(clone).toBeInstanceOf(ESBlock);
            expect(clone).not.toBe(returnBlock);
            expect(clone).toStrictEqual(returnBlock);
        });
    });

    describe('.toString()', () =>
    {
        it('should print the code of the block', () =>
        {
            const result = returnBlock.toString();

            expect(result).toBe('{ return a + b; }');
        });

        it('should print an empty block', () =>
        {
            const result = emptyBlock.toString();

            expect(result).toBe('{}');
        });
    });
});
