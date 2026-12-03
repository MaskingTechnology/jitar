
import { describe, expect, it } from 'vitest';

import Groups from '../../../src/static/definitions/Groups';
import ExpectedToken from '../../../src/static/errors/ExpectedToken';

import { TOKEN_LISTS } from './fixtures';

describe('static/models/TokenList', () =>
{
    describe('.skipCollection(openId, closeId)', () =>
    {
        it('should read away a collection with nested collections and return its close', () =>
        {
            const list = TOKEN_LISTS.SKIP_NESTED;

            const last = list.skipCollection(Groups.OPEN, Groups.CLOSE);

            expect(last.value).toBe(Groups.CLOSE);
            expect(last.start).toBe(10);
            expect(list.current.value).toBe('=>');
        });

        it('should return the last token when the code ends before the collection closes', () =>
        {
            const list = TOKEN_LISTS.SKIP_UNCLOSED;

            const last = list.skipCollection(Groups.OPEN, Groups.CLOSE);

            expect(last.value).toBe(Groups.CLOSE);
            expect(last.start).toBe(9);
            expect(list.eol).toBeTruthy();
        });
    });

    describe('.peekAfterCollection(openId, closeId)', () =>
    {
        it('should give the token after the collection without moving the position', () =>
        {
            const list = TOKEN_LISTS.PEEK_AFTER;

            const next = list.peekAfterCollection(Groups.OPEN, Groups.CLOSE);

            expect(next?.value).toBe('=>');
            expect(list.position).toBe(0);
        });

        it('should give undefined when the collection ends the code', () =>
        {
            const list = TOKEN_LISTS.PEEK_AFTER_END;

            const next = list.peekAfterCollection(Groups.OPEN, Groups.CLOSE);

            expect(next).toBeUndefined();
            expect(list.position).toBe(0);
        });
    });

    describe('.endPosition', () =>
    {
        it('should give the position directly after the last token', () =>
        {
            const list = TOKEN_LISTS.END_POSITION;

            expect(list.endPosition).toBe(1);
        });

        it('should give zero for an empty list', () =>
        {
            const list = TOKEN_LISTS.END_POSITION_EMPTY;

            expect(list.endPosition).toBe(0);
        });
    });

    describe('.currentHasValue(value) / .nextHasValue(value)', () =>
    {
        it('should compare the current and next token values', () =>
        {
            const list = TOKEN_LISTS.HAS_VALUE;

            expect(list.currentHasValue('a')).toBe(true);
            expect(list.currentHasValue('b')).toBe(false);
            expect(list.nextHasValue('a')).toBe(false);
        });

        it('should give false at the end of the list', () =>
        {
            const list = TOKEN_LISTS.HAS_VALUE_END;

            expect(list.currentHasValue('a')).toBe(false);
            expect(list.nextHasValue('a')).toBe(false);
        });
    });

    describe('.expect(value)', () =>
    {
        it('should give the current token without reading it away when it has the value', () =>
        {
            const list = TOKEN_LISTS.EXPECT_MATCH;

            const token = list.expect('a');

            expect(token.value).toBe('a');
            expect(list.position).toBe(0);
        });

        it('should throw an expected token error at the token position when it has another value', () =>
        {
            const list = TOKEN_LISTS.EXPECT_MISMATCH;

            list.step();

            expect(() => list.expect('}')).toThrow(new ExpectedToken('}', 2));
        });

        it('should throw an expected token error at the end position when the list has ended', () =>
        {
            const list = TOKEN_LISTS.EXPECT_END;

            list.step();

            expect(() => list.expect('}')).toThrow(new ExpectedToken('}', 1));
        });
    });
});
