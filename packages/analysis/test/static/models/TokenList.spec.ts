
import { describe, expect, it } from 'vitest';

import { Group } from '../../../src/static/definitions/Group';

import { TOKEN_LISTS } from './fixtures';

describe('static/models/TokenList', () =>
{
    describe('.skipCollection(openId, closeId)', () =>
    {
        it('should read away a collection with nested collections and return its close', () =>
        {
            const list = TOKEN_LISTS.SKIP_NESTED;

            const last = list.skipCollection(Group.OPEN, Group.CLOSE);

            expect(last.value).toBe(Group.CLOSE);
            expect(last.start).toBe(10);
            expect(list.current.value).toBe('=>');
        });

        it('should return the last token when the code ends before the collection closes', () =>
        {
            const list = TOKEN_LISTS.SKIP_UNCLOSED;

            const last = list.skipCollection(Group.OPEN, Group.CLOSE);

            expect(last.value).toBe(Group.CLOSE);
            expect(last.start).toBe(9);
            expect(list.eol).toBeTruthy();
        });
    });

    describe('.peekAfterCollection(openId, closeId)', () =>
    {
        it('should give the token after the collection without moving the position', () =>
        {
            const list = TOKEN_LISTS.PEEK_AFTER;

            const next = list.peekAfterCollection(Group.OPEN, Group.CLOSE);

            expect(next?.value).toBe('=>');
            expect(list.position).toBe(0);
        });

        it('should give undefined when the collection ends the code', () =>
        {
            const list = TOKEN_LISTS.PEEK_AFTER_END;

            const next = list.peekAfterCollection(Group.OPEN, Group.CLOSE);

            expect(next).toBeUndefined();
            expect(list.position).toBe(0);
        });
    });
});
