
import type SerializedTypedArray from '../../../src/types/serialized/SerializedTypedArray';

function createViewUint16(string: string)
{
    const buffer = new ArrayBuffer(string.length * 2);
    const view = new Uint16Array(buffer);

    for (let index = 0; index < string.length; index++)
    {
        view[index] = string.charCodeAt(index);
    }

    return view;
}

function createViewInt8(string: string)
{
    const buffer = new ArrayBuffer(string.length);
    const view = new Int8Array(buffer);

    for (let index = 0; index < string.length; index++)
    {
        view[index] = string.charCodeAt(index);
    }

    return view;
}

function createViewBigInt64(string: string)
{
    const buffer = new ArrayBuffer(string.length * 8);
    const view = new BigInt64Array(buffer);

    for (let index = 0; index < string.length; index++)
    {
        view[index] = BigInt(string.charCodeAt(index));
    }

    return view;
}

const viewUint16 = createViewUint16('jitar');
const viewInt8 = createViewInt8('jitar');
const viewBigInt64 = createViewBigInt64('jitar');
// A view on only a part of its buffer
const viewPartial = new Uint8Array([1, 2, 3, 4]).subarray(1, 3);

const serializedViewUint16 = { serialized: true, name: 'TypedArray', type: 'Uint16Array', bytes: [106, 0, 105, 0, 116, 0, 97, 0, 114, 0] };
const serializedViewInt8 = { serialized: true, name: 'TypedArray', type: 'Int8Array', bytes: [106, 105, 116, 97, 114] };
const serializedViewBigInt64 = { serialized: true, name: 'TypedArray', type: 'BigInt64Array', bytes: [106, 0, 0, 0, 0, 0, 0, 0, 105, 0, 0, 0, 0, 0, 0, 0, 116, 0, 0, 0, 0, 0, 0, 0, 97, 0, 0, 0, 0, 0, 0, 0, 114, 0, 0, 0, 0, 0, 0, 0] };
const serializedViewPartial = { serialized: true, name: 'TypedArray', type: 'Uint8Array', bytes: [2, 3] };

const nonObject = 42;
const plainObject = {};
const notSerialized = { name: 'TypedArray', type: 'Uint16Array', bytes: [] };
const invalidName = { serialized: true, name: 'OtherBuffer', type: 'Uint16Array', bytes: [] };
const invalidType = { serialized: true, name: 'TypedArray', type: 'Int42Array', bytes: [] };
const invalidBytes = { serialized: true, name: 'TypedArray', type: 'Uint16Array', bytes: {} };

// Globals that are not typed arrays (toString is inherited by globalThis), and a type that is not a string
const globalType = { serialized: true, name: 'TypedArray', type: 'DataView', bytes: [1] };
const inheritedGlobalType = { serialized: true, name: 'TypedArray', type: 'toString', bytes: [] };
const nonStringType = { serialized: true, name: 'TypedArray', type: 42, bytes: [] };

// Each byte must be an integer between 0 and 255, and the length a multiple of the element size
const outOfRangeBytes = { serialized: true, name: 'TypedArray', type: 'Uint8Array', bytes: [300] };
const negativeBytes = { serialized: true, name: 'TypedArray', type: 'Uint8Array', bytes: [-1] };
const fractionBytes = { serialized: true, name: 'TypedArray', type: 'Uint8Array', bytes: [1.5] };
// Input from a client doesn't have to match the serialized type
const nonNumberBytes = { serialized: true, name: 'TypedArray', type: 'Uint8Array', bytes: ['a'] } as unknown as SerializedTypedArray;
const misalignedBytes = { serialized: true, name: 'TypedArray', type: 'Int32Array', bytes: [1, 2, 3] };

// A subclass is serialized as its built-in base type
class Bytes extends Uint8Array {}

const subclassArray = new Bytes([1, 2]);
const serializedSubclassArray = { serialized: true, name: 'TypedArray', type: 'Uint8Array', bytes: [1, 2] };

export const TYPED_ARRAYS =
{
    UINT16: viewUint16,
    UINT16_SERIALIZED: serializedViewUint16,
    INT8: viewInt8,
    INT8_SERIALIZED: serializedViewInt8,
    BIG_INT64: viewBigInt64,
    BIG_INT64_SERIALIZED: serializedViewBigInt64,
    PARTIAL: viewPartial,
    PARTIAL_SERIALIZED: serializedViewPartial,
    NON_OBJECT: nonObject,
    PLAIN_OBJECT: plainObject,
    NOT_SERIALIZED: notSerialized,
    INVALID_NAME: invalidName,
    INVALID_TYPE: invalidType,
    INVALID_BYTES: invalidBytes,
    GLOBAL_TYPE: globalType,
    INHERITED_GLOBAL_TYPE: inheritedGlobalType,
    NON_STRING_TYPE: nonStringType,
    OUT_OF_RANGE_BYTES: outOfRangeBytes,
    NEGATIVE_BYTES: negativeBytes,
    FRACTION_BYTES: fractionBytes,
    NON_NUMBER_BYTES: nonNumberBytes,
    MISALIGNED_BYTES: misalignedBytes,
    SUBCLASS: subclassArray,
    SUBCLASS_SERIALIZED: serializedSubclassArray
};
