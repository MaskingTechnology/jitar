
import { describe, expect, it } from 'vitest';

import { CONTEXTS, ORDERING, SERIALIZERS, SETS } from './fixtures';

const serializer = SERIALIZERS.SET;
const orderedSerializer = SERIALIZERS.ORDERED_SET;
const context = CONTEXTS.ROOT;
const recorder = ORDERING.RECORDER;

describe('serializers/SetSerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize a set', () =>
        {
            const supportsSet = serializer.canSerialize(SETS.EMPTY);

            expect(supportsSet).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsNonObject = serializer.canSerialize(SETS.NON_OBJECT);
            const supportsNonSet = serializer.canSerialize(SETS.NON_SET);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNonSet).toBeFalsy();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize a set', () =>
        {
            const supportsSet = serializer.canDeserialize(SETS.EMPTY_SERIALIZED);

            expect(supportsSet).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(SETS.NON_OBJECT);
            const supportsNotSerialized = serializer.canDeserialize(SETS.NOT_SERIALIZED);
            const supportsInvalidName = serializer.canDeserialize(SETS.INVALID_NAME);
            const supportsInvalidValues = serializer.canDeserialize(SETS.INVALID_VALUES);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNotSerialized).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidValues).toBeFalsy();
        });
    });

    describe('.serialize(set)', () =>
    {
        it('should serialize a set', async () =>
        {
            const resultEmptySet = await serializer.serialize(SETS.EMPTY, context);
            const resultMixedSet = await serializer.serialize(SETS.MIXED, context);
            const resultNestedSet = await serializer.serialize(SETS.NESTED, context);

            expect(resultEmptySet).toStrictEqual(SETS.EMPTY_SERIALIZED);
            expect(resultMixedSet).toStrictEqual(SETS.MIXED_SERIALIZED);
            expect(resultNestedSet).toStrictEqual(SETS.NESTED_SERIALIZED);
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize a set', async () =>
        {
            const resultEmptySet = await serializer.deserialize(SETS.EMPTY_SERIALIZED, context);
            const resultMixedSet = await serializer.deserialize(SETS.MIXED_SERIALIZED, context);
            const resultNestedSet = await serializer.deserialize(SETS.NESTED_SERIALIZED, context);

            expect(resultEmptySet).toStrictEqual(SETS.EMPTY);
            expect(resultMixedSet).toStrictEqual(SETS.MIXED);
            expect(resultNestedSet).toStrictEqual(SETS.NESTED);
        });

        it('should deserialize the values one after another', async () =>
        {
            recorder.clear();

            const result = await orderedSerializer.deserialize(ORDERING.SET_SERIALIZED, context);

            expect(result).toStrictEqual(new Set([1, 2]));
            expect(recorder.events).toStrictEqual(ORDERING.SEQUENTIAL_EVENTS);
        });
    });
});
