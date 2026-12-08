
import { describe, expect, it } from 'vitest';

import TypedArraySerializer from '../../src/serializers/TypedArraySerializer';
import InvalidTypedArray from '../../src/serializers/errors/InvalidTypedArray';

import { TYPED_ARRAYS } from './fixtures';

const serializer = new TypedArraySerializer();

describe('serializers/TypedArraySerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize a typed array', () =>
        {
            const supportsUint16 = serializer.canSerialize(TYPED_ARRAYS.UINT16);
            const supportsInt8 = serializer.canSerialize(TYPED_ARRAYS.INT8);
            const supportsBigInt64 = serializer.canSerialize(TYPED_ARRAYS.BIG_INT64);

            expect(supportsUint16).toBeTruthy();
            expect(supportsInt8).toBeTruthy();
            expect(supportsBigInt64).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsPlainObject = serializer.canSerialize(TYPED_ARRAYS.PLAIN_OBJECT);
            const supportsNonObject = serializer.canSerialize(TYPED_ARRAYS.NON_OBJECT);

            expect(supportsPlainObject).toBeFalsy();
            expect(supportsNonObject).toBeFalsy();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize a typed array', () =>
        {
            const supportsUint16 = serializer.canDeserialize(TYPED_ARRAYS.UINT16_SERIALIZED);
            const supportsInt8 = serializer.canDeserialize(TYPED_ARRAYS.INT8_SERIALIZED);
            const supportsBigInt64 = serializer.canDeserialize(TYPED_ARRAYS.BIG_INT64_SERIALIZED);

            expect(supportsUint16).toBeTruthy();
            expect(supportsInt8).toBeTruthy();
            expect(supportsBigInt64).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(TYPED_ARRAYS.NON_OBJECT);
            const supportsNotSerialized = serializer.canDeserialize(TYPED_ARRAYS.NOT_SERIALIZED);
            const supportsInvalidName = serializer.canDeserialize(TYPED_ARRAYS.INVALID_NAME);
            const supportsInvalidType = serializer.canDeserialize(TYPED_ARRAYS.INVALID_TYPE);
            const supportsInvalidBytes = serializer.canDeserialize(TYPED_ARRAYS.INVALID_BYTES);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNotSerialized).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidType).toBeFalsy();
            expect(supportsInvalidBytes).toBeFalsy();
        });

        it('should tell it cannot deserialize types other than typed arrays', () =>
        {
            const supportsGlobalType = serializer.canDeserialize(TYPED_ARRAYS.GLOBAL_TYPE);
            const supportsInheritedGlobalType = serializer.canDeserialize(TYPED_ARRAYS.INHERITED_GLOBAL_TYPE);
            const supportsNonStringType = serializer.canDeserialize(TYPED_ARRAYS.NON_STRING_TYPE);

            expect(supportsGlobalType).toBeFalsy();
            expect(supportsInheritedGlobalType).toBeFalsy();
            expect(supportsNonStringType).toBeFalsy();
        });
    });

    describe('.serialize(array)', () =>
    {
        it('should serialize a typed array', async () =>
        {
            const resultUint16 = await serializer.serialize(TYPED_ARRAYS.UINT16);
            const resultInt8 = await serializer.serialize(TYPED_ARRAYS.INT8);
            const resultBigInt64 = await serializer.serialize(TYPED_ARRAYS.BIG_INT64);

            expect(resultUint16).toStrictEqual(TYPED_ARRAYS.UINT16_SERIALIZED);
            expect(resultInt8).toStrictEqual(TYPED_ARRAYS.INT8_SERIALIZED);
            expect(resultBigInt64).toStrictEqual(TYPED_ARRAYS.BIG_INT64_SERIALIZED);
        });

        it('should only serialize the viewed part of the buffer', async () =>
        {
            const resultPartial = await serializer.serialize(TYPED_ARRAYS.PARTIAL);

            expect(resultPartial).toStrictEqual(TYPED_ARRAYS.PARTIAL_SERIALIZED);
        });

        it('should serialize a subclass as its built-in type', async () =>
        {
            const resultSubclass = await serializer.serialize(TYPED_ARRAYS.SUBCLASS);

            expect(resultSubclass).toStrictEqual(TYPED_ARRAYS.SUBCLASS_SERIALIZED);
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize a typed array', async () =>
        {
            const resultUint16 = await serializer.deserialize(TYPED_ARRAYS.UINT16_SERIALIZED);
            const resultInt8 = await serializer.deserialize(TYPED_ARRAYS.INT8_SERIALIZED);
            const resultBigInt64 = await serializer.deserialize(TYPED_ARRAYS.BIG_INT64_SERIALIZED);

            expect(resultUint16).toStrictEqual(TYPED_ARRAYS.UINT16);
            expect(resultInt8).toStrictEqual(TYPED_ARRAYS.INT8);
            expect(resultBigInt64).toStrictEqual(TYPED_ARRAYS.BIG_INT64);
        });

        it('should not deserialize a typed array with invalid bytes', async () =>
        {
            const outOfRange = serializer.deserialize(TYPED_ARRAYS.OUT_OF_RANGE_BYTES);
            const negative = serializer.deserialize(TYPED_ARRAYS.NEGATIVE_BYTES);
            const fraction = serializer.deserialize(TYPED_ARRAYS.FRACTION_BYTES);
            const nonNumber = serializer.deserialize(TYPED_ARRAYS.NON_NUMBER_BYTES);

            await expect(outOfRange).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
            await expect(negative).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
            await expect(fraction).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
            await expect(nonNumber).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
        });

        it('should not deserialize a typed array with a misaligned length', async () =>
        {
            const promise = serializer.deserialize(TYPED_ARRAYS.MISALIGNED_BYTES);

            await expect(promise).rejects.toEqual(new InvalidTypedArray('Int32Array'));
        });
    });
});
