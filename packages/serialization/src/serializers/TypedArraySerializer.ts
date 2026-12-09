
import ValueSerializer from '../ValueSerializer';
import InvalidTypedArray from './errors/InvalidTypedArray';

import type TypedArray from '../types/TypedArray';
import type SerializedTypedArray from '../types/serialized/SerializedTypedArray';

type TypedArrayConstructor = (new (buffer: ArrayBuffer) => TypedArray) & { BYTES_PER_ELEMENT: number };

// The allow-list of types that can be (de)serialized, so input can't construct any other global.
const TYPED_ARRAYS: TypedArrayConstructor[] = [
    Int8Array,
    Uint8Array,
    Uint8ClampedArray,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt64Array,
    BigUint64Array
];

export default class TypedArraySerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return this.#getType(value) !== undefined;
    }

    canDeserialize(value: unknown): boolean
    {
        const array = value as SerializedTypedArray;

        return array instanceof Object
            && array.serialized === true
            && array.name === 'TypedArray'
            && this.#findType(array.type) !== undefined
            && array.bytes instanceof Array;
    }

    async serialize(array: TypedArray): Promise<SerializedTypedArray>
    {
        // The type is taken from the allow-list, so a subclass (like a Buffer) is serialized as its base type.

        const type = (this.#getType(array) as TypedArrayConstructor).name;

        // The array can be a view on a part of the buffer, so only that part is serialized.

        const bytes = Array.from(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));

        return { serialized: true, name: 'TypedArray', type: type, bytes: bytes };
    }

    async deserialize(object: SerializedTypedArray): Promise<TypedArray>
    {
        // The type is checked by canDeserialize, so it's always found.

        const clazz = this.#findType(object.type) as TypedArrayConstructor;
        const bytes = object.bytes;

        // A Uint8Array silently wraps or zeroes invalid bytes, and the
        // typed array constructor throws a RangeError for a misaligned length.

        if (this.#isValid(clazz, bytes) === false)
        {
            throw new InvalidTypedArray(object.type);
        }

        const buffer = new Uint8Array(bytes).buffer;

        return new clazz(buffer);
    }

    #getType(value: unknown): TypedArrayConstructor | undefined
    {
        return TYPED_ARRAYS.find(type => value instanceof type);
    }

    #findType(type: unknown): TypedArrayConstructor | undefined
    {
        return TYPED_ARRAYS.find(clazz => clazz.name === type);
    }

    #isValid(clazz: TypedArrayConstructor, bytes: unknown[]): boolean
    {
        return bytes.length % clazz.BYTES_PER_ELEMENT === 0
            && bytes.every(byte => Number.isInteger(byte) && (byte as number) >= 0 && (byte as number) <= 255);
    }
}
