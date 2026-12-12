
import { describe, expect, it } from 'vitest';

import CyclicReferenceFound from '../src/errors/CyclicReferenceFound';
import MaximumDepthExceeded from '../src/errors/MaximumDepthExceeded';
import MaximumInputDepthExceeded from '../src/errors/MaximumInputDepthExceeded';
import NoDeserializerFound from '../src/errors/NoDeserializerFound';
import NoSerializerFound from '../src/errors/NoSerializerFound';

import { NESTING, SERIALIZERS, TYPE_NAMES } from './fixtures';

const overrideSerializer = SERIALIZERS.OVERRIDE;
const typeSerializer = SERIALIZERS.TYPE;
const limitedSerializer = SERIALIZERS.LIMITED;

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

        it('should name the class of an object when no applicable serializer is found', async () =>
        {
            const promiseClass = typeSerializer.serialize(TYPE_NAMES.CLASS_INSTANCE);
            const promiseAnonymousClass = typeSerializer.serialize(TYPE_NAMES.ANONYMOUS_CLASS_INSTANCE);
            const promiseNullPrototype = typeSerializer.serialize(TYPE_NAMES.NULL_PROTOTYPE_OBJECT);
            const promiseOwnConstructor = typeSerializer.serialize(TYPE_NAMES.OWN_CONSTRUCTOR_OBJECT);

            await expect(promiseClass).rejects.toEqual(new NoSerializerFound('Named'));
            await expect(promiseAnonymousClass).rejects.toEqual(new NoSerializerFound('object'));
            await expect(promiseNullPrototype).rejects.toEqual(new NoSerializerFound('object'));
            await expect(promiseOwnConstructor).rejects.toEqual(new NoSerializerFound('Object'));
        });

        it('should throw when a value contains a cyclic reference', async () =>
        {
            const promiseObject = limitedSerializer.serialize(NESTING.CYCLIC_OBJECT);
            const promiseArray = limitedSerializer.serialize(NESTING.CYCLIC_ARRAY);
            const promiseMap = limitedSerializer.serialize(NESTING.CYCLIC_MAP);
            const promiseIndirect = limitedSerializer.serialize(NESTING.CYCLIC_INDIRECT);

            await expect(promiseObject).rejects.toEqual(new CyclicReferenceFound('Object'));
            await expect(promiseArray).rejects.toEqual(new CyclicReferenceFound('Array'));
            await expect(promiseMap).rejects.toEqual(new CyclicReferenceFound('Map'));
            await expect(promiseIndirect).rejects.toEqual(new CyclicReferenceFound('Object'));
        });

        it('should serialize a shared reference that is not cyclic', async () =>
        {
            const result = await limitedSerializer.serialize(NESTING.SHARED_REFERENCE);

            expect(result).toStrictEqual(NESTING.SHARED_REFERENCE_SERIALIZED);
        });

        it('should serialize a value nested up to the maximum depth', async () =>
        {
            const result = await limitedSerializer.serialize(NESTING.AT_MAXIMUM_DEPTH);

            expect(result).toStrictEqual(NESTING.AT_MAXIMUM_DEPTH_SERIALIZED);
        });

        it('should throw when a value is nested deeper than the maximum depth', async () =>
        {
            const promise = limitedSerializer.serialize(NESTING.OVER_MAXIMUM_DEPTH);

            await expect(promise).rejects.toEqual(new MaximumDepthExceeded(NESTING.MAXIMUM_DEPTH));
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

        it('should name the type of a serialized value when no applicable deserializer is found', async () =>
        {
            const promiseUnknown = typeSerializer.deserialize(TYPE_NAMES.SERIALIZED_UNKNOWN);
            const promiseWithoutName = typeSerializer.deserialize(TYPE_NAMES.SERIALIZED_WITHOUT_NAME);

            await expect(promiseUnknown).rejects.toEqual(new NoDeserializerFound('Unknown'));
            await expect(promiseWithoutName).rejects.toEqual(new NoDeserializerFound('Object'));
        });

        it('should deserialize a value nested up to the maximum depth', async () =>
        {
            const result = await limitedSerializer.deserialize(NESTING.AT_MAXIMUM_DEPTH_SERIALIZED);

            expect(result).toStrictEqual(NESTING.AT_MAXIMUM_DEPTH);
        });

        it('should throw when a value is nested deeper than the maximum depth', async () =>
        {
            const promise = limitedSerializer.deserialize(NESTING.OVER_MAXIMUM_DEPTH_SERIALIZED);

            await expect(promise).rejects.toEqual(new MaximumInputDepthExceeded(NESTING.MAXIMUM_DEPTH));
        });
    });
});
