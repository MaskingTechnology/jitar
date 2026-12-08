
import { describe, expect, it } from 'vitest';

import PrimitiveSerializer from '../../src/serializers/PrimitiveSerializer';

import { PRIMITIVES } from './fixtures';

const serializer = new PrimitiveSerializer();

describe('serializers/PrimitiveSerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize a primitive', () =>
        {
            const supportsNumber = serializer.canSerialize(PRIMITIVES.NUMBER);
            const supportsBool = serializer.canSerialize(PRIMITIVES.BOOL);
            const supportsString = serializer.canSerialize(PRIMITIVES.STRING);
            const supportsNull = serializer.canSerialize(PRIMITIVES.NULL);
            const supportsUndefined = serializer.canSerialize(PRIMITIVES.UNDEFINED);

            expect(supportsNumber).toBeTruthy();
            expect(supportsBool).toBeTruthy();
            expect(supportsString).toBeTruthy();
            expect(supportsNull).toBeTruthy();
            expect(supportsUndefined).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsObject = serializer.canSerialize(PRIMITIVES.OBJECT);
            const supportsNullPrototype = serializer.canSerialize(PRIMITIVES.NULL_PROTOTYPE);
            const supportsFunction = serializer.canSerialize(PRIMITIVES.FUNCTION);

            expect(supportsObject).toBeFalsy();
            expect(supportsNullPrototype).toBeFalsy();
            expect(supportsFunction).toBeFalsy();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize a primitive', () =>
        {
            const supportsNumber = serializer.canDeserialize(PRIMITIVES.NUMBER);
            const supportsBool = serializer.canDeserialize(PRIMITIVES.BOOL);
            const supportsString = serializer.canDeserialize(PRIMITIVES.STRING);
            const supportsNull = serializer.canDeserialize(PRIMITIVES.NULL);
            const supportsUndefined = serializer.canDeserialize(PRIMITIVES.UNDEFINED);

            expect(supportsNumber).toBeTruthy();
            expect(supportsBool).toBeTruthy();
            expect(supportsString).toBeTruthy();
            expect(supportsNull).toBeTruthy();
            expect(supportsUndefined).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsObject = serializer.canDeserialize(PRIMITIVES.OBJECT);
            const supportsNullPrototype = serializer.canDeserialize(PRIMITIVES.NULL_PROTOTYPE);
            const supportsFunction = serializer.canDeserialize(PRIMITIVES.FUNCTION);

            expect(supportsObject).toBeFalsy();
            expect(supportsNullPrototype).toBeFalsy();
            expect(supportsFunction).toBeFalsy();
        });
    });

    describe('.serialize(primitive)', () =>
    {
        it('should serialize a primitive', async () =>
        {
            const resultNumber = await serializer.serialize(PRIMITIVES.NUMBER);
            const resultBool = await serializer.serialize(PRIMITIVES.BOOL);
            const resultString = await serializer.serialize(PRIMITIVES.STRING);
            const resultNull = await serializer.serialize(PRIMITIVES.NULL);
            const resultUndefined = await serializer.serialize(PRIMITIVES.UNDEFINED);

            expect(resultNumber).toBe(PRIMITIVES.NUMBER);
            expect(resultBool).toBe(PRIMITIVES.BOOL);
            expect(resultString).toBe(PRIMITIVES.STRING);
            expect(resultNull).toBe(PRIMITIVES.NULL);
            expect(resultUndefined).toBe(PRIMITIVES.UNDEFINED);
        });
    });

    describe('.deserialize(primitive)', () =>
    {
        it('should deserialize a primitive', async () =>
        {
            const resultNumber = await serializer.deserialize(PRIMITIVES.NUMBER);
            const resultBool = await serializer.deserialize(PRIMITIVES.BOOL);
            const resultString = await serializer.deserialize(PRIMITIVES.STRING);
            const resultNull = await serializer.deserialize(PRIMITIVES.NULL);
            const resultUndefined = await serializer.deserialize(PRIMITIVES.UNDEFINED);

            expect(resultNumber).toBe(PRIMITIVES.NUMBER);
            expect(resultBool).toBe(PRIMITIVES.BOOL);
            expect(resultString).toBe(PRIMITIVES.STRING);
            expect(resultNull).toBe(PRIMITIVES.NULL);
            expect(resultUndefined).toBe(PRIMITIVES.UNDEFINED);
        });
    });
});
