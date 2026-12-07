
import ValueSerializer from '../ValueSerializer';
import SerializedBuffer from '../types/serialized/SerializedBuffer';
import InvalidBufferString from './errors/InvalidBufferString';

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
        try
        {
            // A buffer can be sent to a runtime without Buffer (like a browser). A Buffer is a
            // Uint8Array, so the bytes are still usable there, without the Buffer specific methods.

            return this.#isSupported()
                ? Buffer.from(object.base64, 'base64')
                : Uint8Array.from(atob(object.base64), character => character.charCodeAt(0));
        }
        catch
        {
            throw new InvalidBufferString(object.base64);
        }
    }

    #isSupported(): boolean
    {
        return typeof Buffer !== 'undefined';
    }
}
