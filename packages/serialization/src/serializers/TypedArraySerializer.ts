
import ValueSerializer from '../ValueSerializer';
import Base64Converter from '../utils/Base64Converter';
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

const base64Converter = new Base64Converter();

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
            && typeof array.base64 === 'string';
    }

    async serialize(array: TypedArray): Promise<SerializedTypedArray>
    {
        // The type is taken from the allow-list, so a subclass (like a Buffer) is serialized as its base type.

        const type = (this.#getType(array) as TypedArrayConstructor).name;

        // The array can be a view on a part of the buffer, so only that part is serialized.

        const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
        const base64 = base64Converter.encode(bytes);

        return { serialized: true, name: 'TypedArray', type: type, base64: base64 };
    }

    async deserialize(object: SerializedTypedArray): Promise<TypedArray>
    {
        // The type is checked by canDeserialize, so it's always found.

        const clazz = this.#findType(object.type) as TypedArrayConstructor;

        if (base64Converter.isValid(object.base64) === false)
        {
            throw new InvalidTypedArray(object.type);
        }

        const bytes = base64Converter.decode(object.base64);

        // The typed array constructor throws a RangeError for a misaligned length.

        if (bytes.length % clazz.BYTES_PER_ELEMENT !== 0)
        {
            throw new InvalidTypedArray(object.type);
        }

        return new clazz(bytes.buffer);
    }

    #getType(value: unknown): TypedArrayConstructor | undefined
    {
        return TYPED_ARRAYS.find(type => value instanceof type);
    }

    #findType(type: unknown): TypedArrayConstructor | undefined
    {
        return TYPED_ARRAYS.find(clazz => clazz.name === type);
    }
}
