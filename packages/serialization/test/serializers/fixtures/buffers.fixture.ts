
const VALID_BASE64_DATA = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAABEElEQVR42mL8//8/AyUYIIgB';
const INVALID_BASE64_DATA = `##${VALID_BASE64_DATA}??`;

const validBuffer = Buffer.from(VALID_BASE64_DATA, 'base64');

// What a runtime without Buffer (like a browser) deserializes the buffer to
const validBytes = new Uint8Array(validBuffer);

const serializedValidBuffer = { serialized: true, name: 'Buffer', base64: VALID_BASE64_DATA };

const emptyBuffer = Buffer.alloc(0);
const serializedEmptyBuffer = { serialized: true, name: 'Buffer', base64: '' };

const nonObject = 42;
const nonBuffer = new Map();
const notSerialized = { name: 'Buffer', base64: '' };
const invalidName = { serialized: true, name: 'Map', base64: VALID_BASE64_DATA };
const invalidBufferValue = { serialized: true, name: 'Buffer', base64: true };
const invalidBufferString = { serialized: true, name: 'Buffer', base64: INVALID_BASE64_DATA };

// Serialization always pads, so a length that is not a multiple of 4 is corrupt
const unpaddedBufferString = { serialized: true, name: 'Buffer', base64: 'QUJDQQ' };

export const BUFFERS =
{
    VALID: validBuffer,
    VALID_BYTES: validBytes,
    VALID_SERIALIZED: serializedValidBuffer,
    EMPTY: emptyBuffer,
    EMPTY_SERIALIZED: serializedEmptyBuffer,
    NON_OBJECT: nonObject,
    NON_BUFFER: nonBuffer,
    NOT_SERIALIZED: notSerialized,
    INVALID_NAME: invalidName,
    INVALID_BUFFER_VALUE: invalidBufferValue,
    INVALID_BUFFER_STRING: invalidBufferString,
    UNPADDED_BUFFER_STRING: unpaddedBufferString
};
