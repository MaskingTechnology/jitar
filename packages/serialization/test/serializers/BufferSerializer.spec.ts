
import { describe, expect, it, vi } from 'vitest';

import BufferSerializer from '../../src/serializers/BufferSerializer';
import InvalidBufferString from '../../src/serializers/errors/InvalidBufferString';

import { BUFFERS } from './fixtures';

const serializer = new BufferSerializer();

describe('serializers/BufferSerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize a buffer', () =>
        {
            const supportsBuffer = serializer.canSerialize(BUFFERS.VALID);

            expect(supportsBuffer).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsNonObject = serializer.canSerialize(BUFFERS.NON_OBJECT);
            const supportsNonBuffer = serializer.canSerialize(BUFFERS.NON_BUFFER);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNonBuffer).toBeFalsy();
        });

        it('should tell it cannot serialize in a runtime without Buffer', () =>
        {
            vi.stubGlobal('Buffer', undefined);

            try
            {
                const supportsBuffer = serializer.canSerialize(BUFFERS.VALID);

                expect(supportsBuffer).toBeFalsy();
            }
            finally
            {
                vi.unstubAllGlobals();
            }
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize a buffer', () =>
        {
            const supportsBuffer = serializer.canDeserialize(BUFFERS.VALID_SERIALIZED);

            expect(supportsBuffer).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(BUFFERS.NON_OBJECT);
            const supportsNotSerialized = serializer.canDeserialize(BUFFERS.NOT_SERIALIZED);
            const supportsInvalidName = serializer.canDeserialize(BUFFERS.INVALID_NAME);
            const supportsInvalidBufferValue = serializer.canDeserialize(BUFFERS.INVALID_BUFFER_VALUE);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNotSerialized).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidBufferValue).toBeFalsy();
        });
    });

    describe('.serialize(buffer)', () =>
    {
        it('should serialize a buffer', async () =>
        {
            const resultValidBuffer = await serializer.serialize(BUFFERS.VALID);

            expect(resultValidBuffer).toStrictEqual(BUFFERS.VALID_SERIALIZED);
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize a buffer', async () =>
        {
            const resultValidBuffer = await serializer.deserialize(BUFFERS.VALID_SERIALIZED);

            expect(resultValidBuffer).toStrictEqual(BUFFERS.VALID);
        });

        it('should deserialize an empty buffer', async () =>
        {
            const resultEmptyBuffer = await serializer.deserialize(BUFFERS.EMPTY_SERIALIZED);

            expect(resultEmptyBuffer).toStrictEqual(BUFFERS.EMPTY);
        });

        it('should not deserialize a buffer with invalid characters', async () =>
        {
            const promise = serializer.deserialize(BUFFERS.INVALID_BUFFER_STRING);

            await expect(promise).rejects.toEqual(new InvalidBufferString(BUFFERS.INVALID_BUFFER_STRING.base64));
        });

        it('should not deserialize a buffer with missing padding', async () =>
        {
            const promise = serializer.deserialize(BUFFERS.UNPADDED_BUFFER_STRING);

            await expect(promise).rejects.toEqual(new InvalidBufferString(BUFFERS.UNPADDED_BUFFER_STRING.base64));
        });

        it('should deserialize a buffer to bytes in a runtime without Buffer', async () =>
        {
            vi.stubGlobal('Buffer', undefined);

            try
            {
                const resultValidBuffer = await serializer.deserialize(BUFFERS.VALID_SERIALIZED);

                expect(resultValidBuffer).toStrictEqual(BUFFERS.VALID_BYTES);
            }
            finally
            {
                vi.unstubAllGlobals();
            }
        });

        it('should throw on an invalid buffer string in a runtime without Buffer', async () =>
        {
            vi.stubGlobal('Buffer', undefined);

            try
            {
                const promise = serializer.deserialize(BUFFERS.INVALID_BUFFER_STRING);

                await expect(promise).rejects.toEqual(new InvalidBufferString(BUFFERS.INVALID_BUFFER_STRING.base64));
            }
            finally
            {
                vi.unstubAllGlobals();
            }
        });
    });
});
