
import { describe, expect, it } from 'vitest';

import Serializer from '../../src/Serializer';
import PrimitiveSerializer from '../../src/serializers/PrimitiveSerializer';
import ObjectSerializer from '../../src/serializers/ObjectSerializer';

import { OBJECTS } from './fixtures';

const serializer = new ObjectSerializer();
const parent = new Serializer();

parent.addSerializer(serializer);
parent.addSerializer(new PrimitiveSerializer());

describe('serializers/ObjectSerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize an object', () =>
        {
            const supportsObject = serializer.canSerialize(OBJECTS.EMPTY);

            expect(supportsObject).toBeTruthy();
        });

        it('should tell it can serialize an object without a prototype', () =>
        {
            const supportsNullPrototype = serializer.canSerialize(OBJECTS.NULL_PROTOTYPE);

            expect(supportsNullPrototype).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsNonObject = serializer.canSerialize(OBJECTS.NON_OBJECT);
            const supportsSpecificObject = serializer.canSerialize(OBJECTS.SPECIFIC_OBJECT);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsSpecificObject).toBeFalsy();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize an object', () =>
        {
            const supportsObject = serializer.canDeserialize(OBJECTS.EMPTY_SERIALIZED);

            expect(supportsObject).toBeTruthy();
        });

        it('should tell it can deserialize a raw object without the marker key', () =>
        {
            const supportsRawObject = serializer.canDeserialize(OBJECTS.RAW);

            expect(supportsRawObject).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(OBJECTS.NON_OBJECT);
            const supportsSpecificObject = serializer.canDeserialize(OBJECTS.SPECIFIC_OBJECT);
            const supportsInvalidName = serializer.canDeserialize(OBJECTS.INVALID_NAME);
            const supportsInvalidEntries = serializer.canDeserialize(OBJECTS.INVALID_ENTRIES);
            const supportsUnknownSerialized = serializer.canDeserialize(OBJECTS.UNKNOWN_SERIALIZED);
            const supportsMarkerObject = serializer.canDeserialize(OBJECTS.MARKER);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsSpecificObject).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidEntries).toBeFalsy();
            expect(supportsUnknownSerialized).toBeFalsy();
            expect(supportsMarkerObject).toBeFalsy();
        });
    });

    describe('.serialize(object)', () =>
    {
        it('should serialize an object', async () =>
        {
            const resultEmptyObject = await serializer.serialize(OBJECTS.EMPTY);
            const resultMixedObject = await serializer.serialize(OBJECTS.MIXED);
            const resultNestedObject = await serializer.serialize(OBJECTS.NESTED);

            expect(resultEmptyObject).toStrictEqual(OBJECTS.EMPTY_SERIALIZED);
            expect(resultMixedObject).toStrictEqual(OBJECTS.MIXED_SERIALIZED);
            expect(resultNestedObject).toStrictEqual(OBJECTS.NESTED_SERIALIZED);
        });

        it('should serialize an object without a prototype', async () =>
        {
            const resultNullPrototype = await serializer.serialize(OBJECTS.NULL_PROTOTYPE);

            expect(resultNullPrototype).toStrictEqual(OBJECTS.NULL_PROTOTYPE_SERIALIZED);
        });

        it('should serialize an object that has the shape of a serialized value', async () =>
        {
            const resultMarkerObject = await serializer.serialize(OBJECTS.MARKER);

            expect(resultMarkerObject).toStrictEqual(OBJECTS.MARKER_SERIALIZED);
        });

        it('should keep a __proto__ key as an own entry', async () =>
        {
            const resultPrototypeKey = await serializer.serialize(OBJECTS.PROTOTYPE_KEY);

            expect(Object.keys(resultPrototypeKey.entries)).toStrictEqual(['__proto__', 'a']);
            expect(resultPrototypeKey).toStrictEqual(OBJECTS.PROTOTYPE_KEY_SERIALIZED);
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize an object', async () =>
        {
            const resultEmptyObject = await serializer.deserialize(OBJECTS.EMPTY_SERIALIZED);
            const resultMixedObject = await serializer.deserialize(OBJECTS.MIXED_SERIALIZED);
            const resultNestedObject = await serializer.deserialize(OBJECTS.NESTED_SERIALIZED);

            expect(resultEmptyObject).toStrictEqual(OBJECTS.EMPTY);
            expect(resultMixedObject).toStrictEqual(OBJECTS.MIXED);
            expect(resultNestedObject).toStrictEqual(OBJECTS.NESTED);
        });

        it('should not replace the prototype with a __proto__ key', async () =>
        {
            const resultPrototypeKey = await serializer.deserialize(OBJECTS.PROTOTYPE_KEY_SERIALIZED);

            expect(Object.getPrototypeOf(resultPrototypeKey)).toBe(Object.prototype);
            expect(resultPrototypeKey.isAdmin).toBeUndefined();
            expect(Object.keys(resultPrototypeKey)).toStrictEqual(['__proto__', 'a']);
            expect(resultPrototypeKey).toStrictEqual(OBJECTS.PROTOTYPE_KEY);
        });

        it('should not replace the prototype of a raw object with a __proto__ key', async () =>
        {
            const resultPrototypeKey = await serializer.deserialize(OBJECTS.PROTOTYPE_KEY);

            expect(Object.getPrototypeOf(resultPrototypeKey)).toBe(Object.prototype);
            expect(resultPrototypeKey.isAdmin).toBeUndefined();
            expect(resultPrototypeKey).toStrictEqual(OBJECTS.PROTOTYPE_KEY);
        });

        it('should deserialize an object that has the shape of a serialized value', async () =>
        {
            const resultMarkerObject = await serializer.deserialize(OBJECTS.MARKER_SERIALIZED);

            expect(resultMarkerObject).toStrictEqual(OBJECTS.MARKER);
        });

        it('should deserialize an object without a prototype to a regular object', async () =>
        {
            const resultNullPrototype = await serializer.deserialize(OBJECTS.NULL_PROTOTYPE_SERIALIZED);

            expect(resultNullPrototype).toStrictEqual(OBJECTS.NULL_PROTOTYPE_DESERIALIZED);
        });

        it('should deserialize a raw object without a prototype', async () =>
        {
            const resultNullPrototype = await serializer.deserialize(OBJECTS.NULL_PROTOTYPE);

            expect(resultNullPrototype).toStrictEqual(OBJECTS.NULL_PROTOTYPE_DESERIALIZED);
        });

        it('should deserialize a raw object as a copy', async () =>
        {
            const resultRawObject = await serializer.deserialize(OBJECTS.RAW);

            expect(resultRawObject).toStrictEqual(OBJECTS.RAW);
            expect(resultRawObject).not.toBe(OBJECTS.RAW);
        });
    });
});
