
import { describe, expect, it } from 'vitest';

import InvalidTypedArray from '../../src/serializers/errors/InvalidTypedArray';

import { SERIALIZERS, TYPED_ARRAYS } from './fixtures';

const serializer = SERIALIZERS.TYPED_ARRAY;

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
            const supportsNonStringBase64 = serializer.canDeserialize(TYPED_ARRAYS.NON_STRING_BASE64);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNotSerialized).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidType).toBeFalsy();
            expect(supportsNonStringBase64).toBeFalsy();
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

        it('should not deserialize a typed array with invalid base64', async () =>
        {
            const invalidCharacters = serializer.deserialize(TYPED_ARRAYS.INVALID_CHARACTERS_BASE64);
            const unpadded = serializer.deserialize(TYPED_ARRAYS.UNPADDED_BASE64);
            const whitespace = serializer.deserialize(TYPED_ARRAYS.WHITESPACE_BASE64);

            await expect(invalidCharacters).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
            await expect(unpadded).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
            await expect(whitespace).rejects.toEqual(new InvalidTypedArray('Uint8Array'));
        });

        it('should not deserialize a typed array with a misaligned length', async () =>
        {
            const promise = serializer.deserialize(TYPED_ARRAYS.MISALIGNED_BYTES);

            await expect(promise).rejects.toEqual(new InvalidTypedArray('Int32Array'));
        });
    });
});
