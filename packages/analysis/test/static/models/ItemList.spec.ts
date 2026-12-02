
import { describe, expect, it } from 'vitest';

import { ITEMS, ITEM_LISTS } from './fixtures';

describe('static/models/ItemList', () =>
{
    describe('.size', () =>
    {
        it('should give the number of items', () =>
        {
            const emptySize = ITEM_LISTS.EMPTY.size;
            const filledSize = ITEM_LISTS.START.size;

            expect(emptySize).toBe(0);
            expect(filledSize).toBe(3);
        });
    });

    describe('.eol', () =>
    {
        it('should be at the end of an empty list', () =>
        {
            const eol = ITEM_LISTS.EMPTY.eol;
            const notAtEnd = ITEM_LISTS.EMPTY.notAtEnd();

            expect(eol).toBeTruthy();
            expect(notAtEnd).toBeFalsy();
        });

        it('should not be at the end at the start of a filled list', () =>
        {
            const eol = ITEM_LISTS.START.eol;
            const notAtEnd = ITEM_LISTS.START.notAtEnd();

            expect(eol).toBeFalsy();
            expect(notAtEnd).toBeTruthy();
        });
    });

    describe('.current / .next / .previous', () =>
    {
        it('should give the items around the start position', () =>
        {
            const list = ITEM_LISTS.START;

            expect(list.position).toBe(0);
            expect(list.current).toBe('a');
            expect(list.next).toBe('b');
            expect(list.previous).toBeUndefined();
        });
    });

    describe('.get(index)', () =>
    {
        it('should get the item at the index without moving the position', () =>
        {
            const list = ITEM_LISTS.START;

            const item = list.get(2);

            expect(item).toBe('c');
            expect(list.position).toBe(0);
        });
    });

    describe('.step(amount)', () =>
    {
        it('should move one position forward by default', () =>
        {
            const list = ITEM_LISTS.STEP;

            const current = list.step();

            expect(current).toBe('b');
            expect(list.position).toBe(1);
            expect(list.previous).toBe('a');
        });

        it('should move the given amount forward', () =>
        {
            const list = ITEM_LISTS.STEP_AMOUNT;

            const current = list.step(2);

            expect(current).toBe('c');
            expect(list.position).toBe(2);
        });
    });

    describe('.stepBack(amount)', () =>
    {
        it('should move one position back by default', () =>
        {
            const list = ITEM_LISTS.STEP_BACK;
            list.step(2);

            const current = list.stepBack();

            expect(current).toBe('b');
            expect(list.position).toBe(1);
        });

        it('should move the given amount back', () =>
        {
            const list = ITEM_LISTS.STEP_BACK_AMOUNT;
            list.step(2);

            const current = list.stepBack(2);

            expect(current).toBe('a');
            expect(list.position).toBe(0);
        });
    });

    describe('.hasNext()', () =>
    {
        it('should tell if there is a next item', () =>
        {
            const list = ITEM_LISTS.END;

            const hasNextAtStart = list.hasNext();
            list.step(2);
            const hasNextAtLast = list.hasNext();
            list.step();
            const eol = list.eol;

            expect(hasNextAtStart).toBeTruthy();
            expect(hasNextAtLast).toBeFalsy();
            expect(eol).toBeTruthy();
        });
    });

    describe('.items', () =>
    {
        it('should give a copy of the items', () =>
        {
            const list = ITEM_LISTS.ITEMS;

            list.items.push('x');

            expect(list.items).toEqual(['a', 'b', 'c']);
            expect(list.size).toBe(3);
        });
    });

    describe('.insert(...items)', () =>
    {
        it('should not change the items it was created with', () =>
        {
            const list = ITEM_LISTS.INSERT_SOURCE;

            list.insert('x');

            expect(ITEMS.INSERT_SOURCE).toEqual(['a', 'b', 'c']);
            expect(list.items).toEqual(['x', 'a', 'b', 'c']);
        });

        it('should insert the items at the current position', () =>
        {
            const list = ITEM_LISTS.INSERT;
            list.step();

            list.insert('x', 'y');

            expect(list.items).toEqual(['a', 'x', 'y', 'b', 'c']);
            expect(list.current).toBe('x');
            expect(list.size).toBe(5);
        });
    });

    describe('.peek(read)', () =>
    {
        it('should return the read result and restore the position', () =>
        {
            const list = ITEM_LISTS.PEEK;

            const result = list.peek(() => list.step(2));

            expect(result).toBe('c');
            expect(list.position).toBe(0);
        });

        it('should restore the position when reading fails', () =>
        {
            const list = ITEM_LISTS.PEEK_FAILURE;

            const read = () => list.peek(() =>
            {
                list.step(2);

                throw new Error('failed');
            });

            expect(read).toThrow('failed');
            expect(list.position).toBe(0);
        });

        it('should keep the items inserted while reading', () =>
        {
            const list = ITEM_LISTS.PEEK_INSERT;

            list.peek(() =>
            {
                list.step();
                list.insert('x');
            });

            expect(list.items).toEqual(['a', 'x', 'b', 'c']);
            expect(list.position).toBe(0);
        });
    });
});
