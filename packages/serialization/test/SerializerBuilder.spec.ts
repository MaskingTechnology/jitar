
import { describe, expect, it, vi } from 'vitest';

import CyclicReferenceFound from '../src/errors/CyclicReferenceFound';
import NoDeserializerFound from '../src/errors/NoDeserializerFound';
import NoSerializerFound from '../src/errors/NoSerializerFound';
import SerializerBuilder from '../src/SerializerBuilder';
import TemporalNotSupported from '../src/serializers/errors/TemporalNotSupported';

import { NESTING } from './fixtures';

import
{
    ARRAYS, BIG_INTEGERS, BUFFERS, CLASSES, DATES, ERRORS, MAPS, OBJECTS, PRIMITIVES,
    REGULAR_EXPRESSIONS, SETS, TEMPORALS, TYPED_ARRAYS, URLS, classResolver
} from './serializers/fixtures';

// The serializers themselves are tested in their own specs. These tests only verify
// that the builder registers every built-in serializer in a working order.

describe('SerializerBuilder', () =>
{
    describe('.build(classResolver)', () =>
    {
        const serializer = SerializerBuilder.build(classResolver);
        const serializerWithoutResolver = SerializerBuilder.build();

        it('should build a serializer that serializes all built-in types', async () =>
        {
            const resultPrimitive = await serializer.serialize(PRIMITIVES.STRING);
            const resultObject = await serializer.serialize(OBJECTS.NESTED);
            const resultArray = await serializer.serialize(ARRAYS.NESTED);
            const resultClass = await serializer.serialize(CLASSES.NESTED_INSTANCE);
            const resultError = await serializer.serialize(ERRORS.PLAIN);
            const resultRegExp = await serializer.serialize(REGULAR_EXPRESSIONS.VALID);
            const resultBigInt = await serializer.serialize(BIG_INTEGERS.VALID);
            const resultUrl = await serializer.serialize(URLS.VALID);
            const resultDate = await serializer.serialize(DATES.FIXED);
            const resultSet = await serializer.serialize(SETS.NESTED);
            const resultMap = await serializer.serialize(MAPS.NESTED);
            const resultTypedArray = await serializer.serialize(TYPED_ARRAYS.INT8);
            const resultBuffer = await serializer.serialize(BUFFERS.VALID);

            expect(resultPrimitive).toBe(PRIMITIVES.STRING);
            expect(resultObject).toStrictEqual(OBJECTS.NESTED_SERIALIZED);
            expect(resultArray).toStrictEqual(ARRAYS.NESTED);
            expect(resultClass).toStrictEqual(CLASSES.NESTED_SERIALIZED);
            expect(resultError).toStrictEqual(ERRORS.PLAIN_SERIALIZED);
            expect(resultRegExp).toStrictEqual(REGULAR_EXPRESSIONS.VALID_SERIALIZED);
            expect(resultBigInt).toStrictEqual(BIG_INTEGERS.VALID_SERIALIZED);
            expect(resultUrl).toStrictEqual(URLS.VALID_SERIALIZED);
            expect(resultDate).toStrictEqual(DATES.FIXED_SERIALIZED);
            expect(resultSet).toStrictEqual(SETS.NESTED_SERIALIZED);
            expect(resultMap).toStrictEqual(MAPS.NESTED_SERIALIZED);
            expect(resultTypedArray).toStrictEqual(TYPED_ARRAYS.INT8_SERIALIZED);
            expect(resultBuffer).toStrictEqual(BUFFERS.VALID_SERIALIZED);
        });

        it('should build a serializer that deserializes all built-in types', async () =>
        {
            const resultPrimitive = await serializer.deserialize(PRIMITIVES.STRING);
            const resultObject = await serializer.deserialize(OBJECTS.NESTED_SERIALIZED);
            const resultArray = await serializer.deserialize(ARRAYS.NESTED);
            const resultClass = await serializer.deserialize(CLASSES.NESTED_SERIALIZED);
            const resultError = await serializer.deserialize(ERRORS.PLAIN_SERIALIZED);
            const resultRegExp = await serializer.deserialize(REGULAR_EXPRESSIONS.VALID_SERIALIZED);
            const resultBigInt = await serializer.deserialize(BIG_INTEGERS.VALID_SERIALIZED);
            const resultUrl = await serializer.deserialize(URLS.VALID_SERIALIZED);
            const resultDate = await serializer.deserialize(DATES.FIXED_SERIALIZED);
            const resultSet = await serializer.deserialize(SETS.NESTED_SERIALIZED);
            const resultMap = await serializer.deserialize(MAPS.NESTED_SERIALIZED);
            const resultTypedArray = await serializer.deserialize(TYPED_ARRAYS.INT8_SERIALIZED);
            const resultBuffer = await serializer.deserialize(BUFFERS.VALID_SERIALIZED);

            expect(resultPrimitive).toBe(PRIMITIVES.STRING);
            expect(resultObject).toStrictEqual(OBJECTS.NESTED);
            expect(resultArray).toStrictEqual(ARRAYS.NESTED);
            expect(resultClass).toStrictEqual(CLASSES.NESTED_INSTANCE);
            expect(resultError).toStrictEqual(ERRORS.PLAIN);
            expect(resultRegExp).toStrictEqual(REGULAR_EXPRESSIONS.VALID);
            expect(resultBigInt).toBe(BIG_INTEGERS.VALID);
            expect(resultUrl).toStrictEqual(URLS.VALID);
            expect(resultDate).toStrictEqual(DATES.FIXED);
            expect(resultSet).toStrictEqual(SETS.NESTED);
            expect(resultMap).toStrictEqual(MAPS.NESTED);
            expect(resultTypedArray).toStrictEqual(TYPED_ARRAYS.INT8);
            expect(resultBuffer).toStrictEqual(BUFFERS.VALID);
        });

        it.skipIf(TEMPORALS.SUPPORTED === false)('should build a serializer that supports temporals', async () =>
        {
            const serialized = await serializer.serialize(TEMPORALS.PLAIN_DATE);
            const deserialized = await serializer.deserialize(TEMPORALS.PLAIN_DATE_SERIALIZED);

            expect(serialized).toStrictEqual(TEMPORALS.PLAIN_DATE_SERIALIZED);
            expect(deserialized).toBeInstanceOf(Temporal.PlainDate);
            expect(TEMPORALS.PLAIN_DATE.equals(deserialized as Temporal.PlainDate)).toBeTruthy();
        });

        it('should build a serializer that handles buffers and temporals in a runtime without them', async () =>
        {
            vi.stubGlobal('Buffer', undefined);
            vi.stubGlobal('Temporal', undefined);

            try
            {
                const browserSerializer = SerializerBuilder.build();

                const resultBuffer = await browserSerializer.deserialize(BUFFERS.VALID_SERIALIZED);
                const promiseTemporal = browserSerializer.deserialize(TEMPORALS.PLAIN_DATE_SERIALIZED);

                expect(resultBuffer).toStrictEqual(BUFFERS.VALID_BYTES);
                await expect(promiseTemporal).rejects.toEqual(new TemporalNotSupported('PlainDate'));
            }
            finally
            {
                vi.unstubAllGlobals();
            }
        });

        it('should build a serializer that round-trips custom errors', async () =>
        {
            const serialized = await serializer.serialize(ERRORS.MESSAGE_CUSTOM);
            const deserialized = await serializer.deserialize(serialized);

            expect(serialized).toStrictEqual(ERRORS.MESSAGE_CUSTOM_SERIALIZED);
            expect(deserialized).toBeInstanceOf(ERRORS.MessageError);
            expect((deserialized as Error).message).toBe(ERRORS.MESSAGE_CUSTOM.message);
        });

        it('should build a serializer that round-trips objects shaped like a serialized value', async () =>
        {
            const serialized = await serializer.serialize(OBJECTS.MARKER);
            const transported = JSON.parse(JSON.stringify(serialized));
            const deserialized = await serializer.deserialize(transported);

            expect(deserialized).toStrictEqual(OBJECTS.MARKER);
        });

        it('should build a serializer that round-trips objects without a prototype', async () =>
        {
            const serialized = await serializer.serialize(OBJECTS.NULL_PROTOTYPE_DATE);
            const transported = JSON.parse(JSON.stringify(serialized));
            const deserialized = await serializer.deserialize(transported);

            expect(deserialized).toStrictEqual(OBJECTS.NULL_PROTOTYPE_DATE_DESERIALIZED);
        });

        it('should build a serializer that deserializes raw objects', async () =>
        {
            const result = await serializer.deserialize(OBJECTS.RAW);

            expect(result).toStrictEqual(OBJECTS.RAW);
        });

        it('should build a serializer that rejects serialized values of an unknown type', async () =>
        {
            const promise = serializer.deserialize(OBJECTS.UNKNOWN_SERIALIZED);

            await expect(promise).rejects.toEqual(new NoDeserializerFound('object'));
        });

        it('should build a serializer that rejects cyclic references', async () =>
        {
            const promise = serializer.serialize(NESTING.CYCLIC_OBJECT);

            await expect(promise).rejects.toEqual(new CyclicReferenceFound('Object'));
        });

        it('should build a serializer without class support when no class resolver is given', async () =>
        {
            const promise = serializerWithoutResolver.serialize(CLASSES.DATA_INSTANCE);

            await expect(promise).rejects.toEqual(new NoSerializerFound('object'));
        });
    });
});
