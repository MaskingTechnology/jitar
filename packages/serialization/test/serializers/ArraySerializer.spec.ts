
import { describe, expect, it } from 'vitest';

import { ARRAYS, CONTEXTS, ORDERING, SERIALIZERS } from './fixtures';

const serializer = SERIALIZERS.ARRAY;
const orderedSerializer = SERIALIZERS.ORDERED_ARRAY;
const context = CONTEXTS.ROOT;
const recorder = ORDERING.RECORDER;

describe('serializers/ArraySerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize an array', () =>
        {
            const supportsArray = serializer.canSerialize(ARRAYS.EMPTY);

            expect(supportsArray).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsNonObject = serializer.canSerialize(ARRAYS.NON_OBJECT);
            const supportsNonArray = serializer.canSerialize(ARRAYS.NON_ARRAY);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNonArray).toBeFalsy();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize an array', () =>
        {
            const supportsArray = serializer.canDeserialize(ARRAYS.EMPTY);

            expect(supportsArray).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(ARRAYS.NON_OBJECT);
            const supportsNonArray = serializer.canDeserialize(ARRAYS.NON_ARRAY);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNonArray).toBeFalsy();
        });
    });

    describe('.serialize(array)', () =>
    {
        it('should serialize an array', async () =>
        {
            const resultEmptyArray = await serializer.serialize(ARRAYS.EMPTY, context);
            const resultMixedArray = await serializer.serialize(ARRAYS.MIXED, context);
            const resultNestedArray = await serializer.serialize(ARRAYS.NESTED, context);

            expect(resultEmptyArray).toStrictEqual(ARRAYS.EMPTY);
            expect(resultMixedArray).toStrictEqual(ARRAYS.MIXED);
            expect(resultNestedArray).toStrictEqual(ARRAYS.NESTED);
        });
    });

    describe('.deserialize(array)', () =>
    {
        it('should deserialize an array', async () =>
        {
            const resultEmptyArray = await serializer.deserialize(ARRAYS.EMPTY, context);
            const resultMixedArray = await serializer.deserialize(ARRAYS.MIXED, context);
            const resultNestedArray = await serializer.deserialize(ARRAYS.NESTED, context);

            expect(resultEmptyArray).toStrictEqual(ARRAYS.EMPTY);
            expect(resultMixedArray).toStrictEqual(ARRAYS.MIXED);
            expect(resultNestedArray).toStrictEqual(ARRAYS.NESTED);
        });

        it('should deserialize the values one after another', async () =>
        {
            recorder.clear();

            const result = await orderedSerializer.deserialize(ORDERING.ARRAY_SERIALIZED, context);

            expect(result).toStrictEqual([1, 2]);
            expect(recorder.events).toStrictEqual(ORDERING.SEQUENTIAL_EVENTS);
        });
    });
});
