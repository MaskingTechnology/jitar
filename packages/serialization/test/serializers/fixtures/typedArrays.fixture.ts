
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

const serializedViewUint16 = { serialized: true, name: 'TypedArray', type: 'Uint16Array', base64: 'agBpAHQAYQByAA==' };
const serializedViewInt8 = { serialized: true, name: 'TypedArray', type: 'Int8Array', base64: 'aml0YXI=' };
const serializedViewBigInt64 = { serialized: true, name: 'TypedArray', type: 'BigInt64Array', base64: 'agAAAAAAAABpAAAAAAAAAHQAAAAAAAAAYQAAAAAAAAByAAAAAAAAAA==' };
const serializedViewPartial = { serialized: true, name: 'TypedArray', type: 'Uint8Array', base64: 'AgM=' };

const nonObject = 42;
const plainObject = {};
const notSerialized = { name: 'TypedArray', type: 'Uint16Array', base64: '' };
const invalidName = { serialized: true, name: 'OtherBuffer', type: 'Uint16Array', base64: '' };
const invalidType = { serialized: true, name: 'TypedArray', type: 'Int42Array', base64: '' };
const nonStringBase64 = { serialized: true, name: 'TypedArray', type: 'Uint16Array', base64: [1] };

// Globals that are not typed arrays (toString is inherited by globalThis), and a type that is not a string
const globalType = { serialized: true, name: 'TypedArray', type: 'DataView', base64: 'AQ==' };
const inheritedGlobalType = { serialized: true, name: 'TypedArray', type: 'toString', base64: '' };
const nonStringType = { serialized: true, name: 'TypedArray', type: 42, base64: '' };

// The base64 must be strict (padded, without other characters), and the length a multiple of the element size
const invalidCharactersBase64 = { serialized: true, name: 'TypedArray', type: 'Uint8Array', base64: 'A%Q=' };
const unpaddedBase64 = { serialized: true, name: 'TypedArray', type: 'Uint8Array', base64: 'AQ' };
const whitespaceBase64 = { serialized: true, name: 'TypedArray', type: 'Uint8Array', base64: 'AQ= =' };
const misalignedBytes = { serialized: true, name: 'TypedArray', type: 'Int32Array', base64: 'AQID' };

// A subclass is serialized as its built-in base type
class Bytes extends Uint8Array {}

const subclassArray = new Bytes([1, 2]);
const serializedSubclassArray = { serialized: true, name: 'TypedArray', type: 'Uint8Array', base64: 'AQI=' };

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
    NON_STRING_BASE64: nonStringBase64,
    GLOBAL_TYPE: globalType,
    INHERITED_GLOBAL_TYPE: inheritedGlobalType,
    NON_STRING_TYPE: nonStringType,
    INVALID_CHARACTERS_BASE64: invalidCharactersBase64,
    UNPADDED_BASE64: unpaddedBase64,
    WHITESPACE_BASE64: whitespaceBase64,
    MISALIGNED_BYTES: misalignedBytes,
    SUBCLASS: subclassArray,
    SUBCLASS_SERIALIZED: serializedSubclassArray
};
