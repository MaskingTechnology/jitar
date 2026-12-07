
import { beforeEach, describe, expect, it } from 'vitest';

import { writer } from './fixtures';

beforeEach(() =>
{
    writer.clear();
});

describe('MemoryWriter', () =>
{
    // The debug, info, warn and error methods are covered by the Logger tests

    describe('.lastMessage', () =>
    {
        it('should return the last written message', () =>
        {
            writer.info('first');
            writer.warn('second');

            expect(writer.lastMessage).toBe('second');
        });

        it('should return undefined when nothing is written', () =>
        {
            expect(writer.lastMessage).toBeUndefined();
        });
    });

    describe('.lastMethod', () =>
    {
        it('should return the method of the last written message', () =>
        {
            writer.info('first');
            writer.warn('second');

            expect(writer.lastMethod).toBe('warn');
        });

        it('should return undefined when nothing is written', () =>
        {
            expect(writer.lastMethod).toBeUndefined();
        });
    });

    describe('.clear()', () =>
    {
        it('should remove all messages and the last method', () =>
        {
            writer.info('message');

            writer.clear();

            expect(writer.messages).toHaveLength(0);
            expect(writer.lastMethod).toBeUndefined();
        });
    });
});
