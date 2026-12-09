
const emptyObject = {};
const mixedObject = { a: 1, b: true, c: 'hello' };
const nestedObject = { a: 1, b: true, c: { d: false, e: true } };

// Application data that has the shape of a serialized value
const markerObject = { serialized: true, name: 'BigInt', value: 'abc' };

const serializedEmptyObject = { serialized: true, name: 'Object', entries: {} };
const serializedMixedObject = { serialized: true, name: 'Object', entries: { a: 1, b: true, c: 'hello' } };
const serializedNestedObject = { serialized: true, name: 'Object', entries: { a: 1, b: true, c: { serialized: true, name: 'Object', entries: { d: false, e: true } } } };
const serializedMarkerObject = { serialized: true, name: 'Object', entries: { serialized: true, name: 'BigInt', value: 'abc' } };

// A dictionary without a prototype is still a plain object, but deserializes to a regular object
const nullPrototypeObject = Object.assign(Object.create(null), { a: 1, b: Object.assign(Object.create(null), { c: 'hello' }) });
const serializedNullPrototypeObject = { serialized: true, name: 'Object', entries: { a: 1, b: { serialized: true, name: 'Object', entries: { c: 'hello' } } } };
const deserializedNullPrototypeObject = { a: 1, b: { c: 'hello' } };

// A dictionary without a prototype with a nested value that needs serialization
const nullPrototypeDateObject = Object.assign(Object.create(null), { date: new Date('2021-01-01T00:00:00.000Z') });
const deserializedNullPrototypeDateObject = { date: new Date('2021-01-01T00:00:00.000Z') };

// JSON.parse creates __proto__ as an own key, which must stay data and never replace the prototype
const prototypeKeyObject = JSON.parse('{ "__proto__": { "isAdmin": true }, "a": 1 }');
const serializedPrototypeKeyObject = JSON.parse('{ "serialized": true, "name": "Object", "entries": { "__proto__": { "serialized": true, "name": "Object", "entries": { "isAdmin": true } }, "a": 1 } }');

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
    NULL_PROTOTYPE: nullPrototypeObject,
    NULL_PROTOTYPE_SERIALIZED: serializedNullPrototypeObject,
    NULL_PROTOTYPE_DESERIALIZED: deserializedNullPrototypeObject,
    NULL_PROTOTYPE_DATE: nullPrototypeDateObject,
    NULL_PROTOTYPE_DATE_DESERIALIZED: deserializedNullPrototypeDateObject,
    PROTOTYPE_KEY: prototypeKeyObject,
    PROTOTYPE_KEY_SERIALIZED: serializedPrototypeKeyObject,
    NON_OBJECT: nonObject,
    SPECIFIC_OBJECT: specificObject,
    RAW: rawObject,
    INVALID_NAME: invalidName,
    INVALID_ENTRIES: invalidEntries,
    UNKNOWN_SERIALIZED: unknownSerialized
};
