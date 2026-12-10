
import ValueSerializer from '../ValueSerializer';
import Base64Converter from '../utils/Base64Converter';
import InvalidBufferString from './errors/InvalidBufferString';

import type SerializedBuffer from '../types/serialized/SerializedBuffer';

const base64Converter = new Base64Converter();

export default class BufferSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return this.#isSupported()
            && value instanceof Buffer;
    }

    canDeserialize(value: unknown): boolean
    {
        const buffer = value as SerializedBuffer;

        return buffer instanceof Object
            && buffer.serialized === true
            && buffer.name === 'Buffer'
            && typeof buffer.base64 === 'string';
    }

    async serialize(buffer: Buffer): Promise<SerializedBuffer>
    {
        return { serialized: true, name: 'Buffer', base64: buffer.toString('base64') };
    }

    async deserialize(object: SerializedBuffer): Promise<Buffer | Uint8Array>
    {
        // Buffer.from skips invalid characters instead of throwing, so corrupt input would silently
        // become different bytes. Serialization always produces padded base64, so it's validated strictly.

        if (base64Converter.isValid(object.base64) === false)
        {
            throw new InvalidBufferString(object.base64);
        }

        // A buffer can be sent to a runtime without Buffer (like a browser). A Buffer is a
        // Uint8Array, so the bytes are still usable there, without the Buffer specific methods.

        return this.#isSupported()
            ? Buffer.from(object.base64, 'base64')
            : base64Converter.decode(object.base64);
    }

    #isSupported(): boolean
    {
        return typeof Buffer !== 'undefined';
    }
}
