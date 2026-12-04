
import { describe, expect, it } from 'vitest';

import NoDeserializerFound from '../src/errors/NoDeserializerFound';
import NoSerializerFound from '../src/errors/NoSerializerFound';

import { SERIALIZERS } from './fixtures';

const overrideSerializer = SERIALIZERS.OVERRIDE;
const typeSerializer = SERIALIZERS.TYPE;

describe('Serializer', () =>
{
    // Adding serializers is already done in the fixture

    describe('.serialize(value)', () =>
    {
        it('should use the last added applicable serializer', async () =>
        {
            const result = await overrideSerializer.serialize(42);

            expect(result).toBe(2);
        });

        it('should use the applicable serializer for a specific value type', async () =>
        {
            const resultNumber = await typeSerializer.serialize(42);
            const resultString = await typeSerializer.serialize('42');

            expect(resultNumber).toBe(42);
            expect(resultString).toBe('42');
        });

        it('should throw when no applicable serializer is found', async () =>
        {
            const promise = typeSerializer.serialize(true);

            await expect(promise).rejects.toEqual(new NoSerializerFound('boolean'));
        });
    });

    describe('.deserialize(value)', () =>
    {
        it('should use the last added applicable deserializer', async () =>
        {
            const result = await overrideSerializer.deserialize(42);

            expect(result).toBe(2);
        });

        it('should use the applicable deserializer for a specific value type', async () =>
        {
            const resultNumber = await typeSerializer.deserialize(42);
            const resultString = await typeSerializer.deserialize('42');

            expect(resultNumber).toBe(42);
            expect(resultString).toBe('42');
        });

        it('should throw when no applicable deserializer is found', async () =>
        {
            const promise = typeSerializer.deserialize(true);

            await expect(promise).rejects.toEqual(new NoDeserializerFound('boolean'));
        });
    });
});
