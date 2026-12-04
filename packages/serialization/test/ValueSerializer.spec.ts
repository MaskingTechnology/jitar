
import { describe, expect, it } from 'vitest';

import ParentSerializerNotSet from '../src/errors/ParentSerializerNotSet';

import { VALUE_SERIALIZERS } from './fixtures';

const childSerializer = VALUE_SERIALIZERS.CHILD;
const orphanSerializer = VALUE_SERIALIZERS.ORPHAN;

describe('ValueSerializer', () =>
{
    describe('.serializeOther(value)', () =>
    {
        it('should delegate to the parent serializer', async () =>
        {
            // The child only handles numbers, so a string can only be serialized by the parent
            const result = await childSerializer.serializeOther('42');

            expect(result).toBe('42');
        });

        it('should throw when the parent serializer is not set', () =>
        {
            const run = () => orphanSerializer.serializeOther('42');

            expect(run).toThrow(new ParentSerializerNotSet());
        });
    });

    describe('.deserializeOther(value)', () =>
    {
        it('should delegate to the parent serializer', async () =>
        {
            const result = await childSerializer.deserializeOther('42');

            expect(result).toBe('42');
        });

        it('should throw when the parent serializer is not set', () =>
        {
            const run = () => orphanSerializer.deserializeOther('42');

            expect(run).toThrow(new ParentSerializerNotSet());
        });
    });
});
