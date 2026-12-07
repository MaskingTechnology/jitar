
const emptyObject = {};
const mixedObject = { a: 1, b: true, c: 'hello' };
const nestedObject = { a: 1, b: true, c: { d: false, e: true } };

// Application data that has the shape of a serialized value
const markerObject = { serialized: true, name: 'BigInt', value: 'abc' };

const serializedEmptyObject = { serialized: true, name: 'Object', entries: {} };
const serializedMixedObject = { serialized: true, name: 'Object', entries: { a: 1, b: true, c: 'hello' } };
const serializedNestedObject = { serialized: true, name: 'Object', entries: { a: 1, b: true, c: { serialized: true, name: 'Object', entries: { d: false, e: true } } } };
const serializedMarkerObject = { serialized: true, name: 'Object', entries: { serialized: true, name: 'BigInt', value: 'abc' } };

const nonObject = 42;
const specificObject = new Map();

// A raw (never serialized) object, like the ones server middleware adds or returns
const rawObject = { a: 1, b: { c: 'hello' } };

// Objects with the marker key are serialized values, so malformed or unknown ones aren't accepted
const invalidName = { serialized: true, name: 'Map', entries: {} };
const invalidEntries = { serialized: true, name: 'Object', entries: 42 };
const unknownSerialized = { serialized: true, name: 'Unknown', value: 'hello' };

export const OBJECTS =
{
    EMPTY: emptyObject,
    EMPTY_SERIALIZED: serializedEmptyObject,
    MIXED: mixedObject,
    MIXED_SERIALIZED: serializedMixedObject,
    NESTED: nestedObject,
    NESTED_SERIALIZED: serializedNestedObject,
    MARKER: markerObject,
    MARKER_SERIALIZED: serializedMarkerObject,
    NON_OBJECT: nonObject,
    SPECIFIC_OBJECT: specificObject,
    RAW: rawObject,
    INVALID_NAME: invalidName,
    INVALID_ENTRIES: invalidEntries,
    UNKNOWN_SERIALIZED: unknownSerialized
};
