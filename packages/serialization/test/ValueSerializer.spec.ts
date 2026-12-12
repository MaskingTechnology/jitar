
import { describe, expect, it } from 'vitest';

import ParentSerializerNotSet from '../src/errors/ParentSerializerNotSet';

import { CONTEXTS, VALUE_SERIALIZERS } from './fixtures';

const childSerializer = VALUE_SERIALIZERS.CHILD;
const orphanSerializer = VALUE_SERIALIZERS.ORPHAN;
const context = CONTEXTS.ROOT;

describe('ValueSerializer', () =>
{
    describe('.serializeOther(value)', () =>
    {
        it('should delegate to the parent serializer', async () =>
        {
            // The child only handles numbers, so a string can only be serialized by the parent
            const result = await childSerializer.serializeOther('42', context);

            expect(result).toBe('42');
        });

        it('should reject when the parent serializer is not set', async () =>
        {
            const promise = orphanSerializer.serializeOther('42', context);

            await expect(promise).rejects.toEqual(new ParentSerializerNotSet());
        });
    });

    describe('.deserializeOther(value)', () =>
    {
        it('should delegate to the parent serializer', async () =>
        {
            const result = await childSerializer.deserializeOther('42', context);

            expect(result).toBe('42');
        });

        it('should reject when the parent serializer is not set', async () =>
        {
            const promise = orphanSerializer.deserializeOther('42', context);

            await expect(promise).rejects.toEqual(new ParentSerializerNotSet());
        });
    });
});
