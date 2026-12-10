
import { describe, expect, it, vi } from 'vitest';

import { Reflector } from '@jitar/analysis';

import ClassNotFound from '../../src/errors/ClassNotFound';
import ClassNotResolvable from '../../src/errors/ClassNotResolvable';
import InvalidClass from '../../src/errors/InvalidClass';

import { CLASSES, CONTEXTS, ORDERING, SERIALIZERS } from './fixtures';

const serializer = SERIALIZERS.CLASS;
const orderedSerializer = SERIALIZERS.ORDERED_CLASS;
const context = CONTEXTS.ROOT;
const recorder = ORDERING.RECORDER;

describe('serializers/ClassSerializer', () =>
{
    describe('.canSerialize(value)', () =>
    {
        it('should tell it can serialize a class instance', () =>
        {
            const supportsClass = serializer.canSerialize(CLASSES.DATA_INSTANCE);

            expect(supportsClass).toBeTruthy();
        });

        it('should tell it cannot serialize others', () =>
        {
            const supportsNonObject = serializer.canSerialize(CLASSES.NON_OBJECT);
            const supportsNonClassObject = serializer.canSerialize(CLASSES.NON_CLASS_OBJECT);
            const supportsNonFunctionConstructor = serializer.canSerialize(CLASSES.NON_FUNCTION_CONSTRUCTOR);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNonClassObject).toBeFalsy();
            expect(supportsNonFunctionConstructor).toBeFalsy();
        });

        it('should check a class only once', () =>
        {
            const isClass = vi.spyOn(Reflector.prototype, 'isClass');

            const first = serializer.canSerialize(CLASSES.CHECKED_INSTANCE);
            const second = serializer.canSerialize(new CLASSES.Checked());

            expect(first).toBeTruthy();
            expect(second).toBeTruthy();
            expect(isClass).toHaveBeenCalledTimes(1);

            isClass.mockRestore();
        });
    });

    describe('.canDeserialize(value)', () =>
    {
        it('should tell it can deserialize a class instance', () =>
        {
            const supportsClass = serializer.canDeserialize(CLASSES.DATA_SERIALIZED);

            expect(supportsClass).toBeTruthy();
        });

        it('should tell it cannot deserialize others', () =>
        {
            const supportsNonObject = serializer.canDeserialize(CLASSES.NON_OBJECT);
            const supportsNotSerialized = serializer.canDeserialize(CLASSES.NOT_SERIALIZED);
            const supportsInvalidName = serializer.canDeserialize(CLASSES.INVALID_NAME);
            const supportsInvalidKey = serializer.canDeserialize(CLASSES.INVALID_KEY);
            const supportsInvalidArgs = serializer.canDeserialize(CLASSES.INVALID_ARGS);
            const supportsInvalidFields = serializer.canDeserialize(CLASSES.INVALID_FIELDS);

            expect(supportsNonObject).toBeFalsy();
            expect(supportsNotSerialized).toBeFalsy();
            expect(supportsInvalidName).toBeFalsy();
            expect(supportsInvalidKey).toBeFalsy();
            expect(supportsInvalidArgs).toBeFalsy();
            expect(supportsInvalidFields).toBeFalsy();
        });
    });

    describe('.serialize(object)', () =>
    {
        it('should serialize a class instance', async () =>
        {
            const resultDataClass = await serializer.serialize(CLASSES.DATA_INSTANCE, context);
            const resultConstructedClass = await serializer.serialize(CLASSES.CONSTRUCTED_INSTANCE, context);
            const resultNestedClass = await serializer.serialize(CLASSES.NESTED_INSTANCE, context);

            expect(resultDataClass).toStrictEqual(CLASSES.DATA_SERIALIZED);
            expect(resultConstructedClass).toStrictEqual(CLASSES.CONSTRUCTED_SERIALIZED);
            expect(resultNestedClass).toStrictEqual(CLASSES.NESTED_SERIALIZED);
        });

        it('should not serialize set or get only variables', async () =>
        {
            const resultPrivateClass = await serializer.serialize(CLASSES.PRIVATE_INSTANCE, context);

            expect(resultPrivateClass).toStrictEqual(CLASSES.PRIVATE_SERIALIZED);
        });

        it('should serialize a rest constructor parameter by its name', async () =>
        {
            const resultRestClass = await serializer.serialize(CLASSES.REST_INSTANCE, context);

            expect(resultRestClass).toStrictEqual(CLASSES.REST_SERIALIZED);
        });

        it('should not serialize a destructured constructor parameter', async () =>
        {
            const resultDestructuredClass = await serializer.serialize(CLASSES.DESTRUCTURED_INSTANCE, context);

            expect(resultDestructuredClass).toStrictEqual(CLASSES.DESTRUCTURED_SERIALIZED);
        });

        it('should throw when the class can not be resolved', async () =>
        {
            const promise = serializer.serialize(CLASSES.UNRESOLVABLE_INSTANCE, context);

            await expect(promise).rejects.toEqual(new ClassNotResolvable('Unresolvable'));
        });
    });

    describe('.deserialize(object)', () =>
    {
        it('should deserialize a class instance', async () =>
        {
            const resultDataClass = await serializer.deserialize(CLASSES.DATA_SERIALIZED, context);
            const resultConstructedClass = await serializer.deserialize(CLASSES.CONSTRUCTED_SERIALIZED, context);
            const resultNestedClass = await serializer.deserialize(CLASSES.NESTED_SERIALIZED, context);

            expect(resultDataClass).toStrictEqual(CLASSES.DATA_INSTANCE);
            expect(resultConstructedClass).toStrictEqual(CLASSES.CONSTRUCTED_INSTANCE);
            expect(resultNestedClass).toStrictEqual(CLASSES.NESTED_INSTANCE);
        });

        it('should pass a rest constructor parameter as separate arguments', async () =>
        {
            const resultRestClass = await serializer.deserialize(CLASSES.REST_SERIALIZED, context);

            expect(resultRestClass).toBeInstanceOf(CLASSES.Rest);
            expect((resultRestClass as unknown as InstanceType<typeof CLASSES.Rest>).values).toStrictEqual(CLASSES.REST_INSTANCE.values);
        });

        it('should throw when the class can not be found', async () =>
        {
            const promise = serializer.deserialize(CLASSES.INVALID_SERIALIZED, context);

            await expect(promise).rejects.toEqual(new ClassNotFound('Invalid'));
        });

        it('should throw when the key resolves to a non-function', async () =>
        {
            const promise = serializer.deserialize(CLASSES.UNSERIALIZABLE, context);

            await expect(promise).rejects.toEqual(new InvalidClass('NotAFunction'));
        });

        it('should deserialize a resolver class named like a global as the resolver class', async () =>
        {
            const resultGlobalNamedClass = await serializer.deserialize(CLASSES.GLOBAL_NAMED_SERIALIZED, context);

            expect(resultGlobalNamedClass).toBeInstanceOf(CLASSES.GlobalNamed);
            expect(resultGlobalNamedClass).toStrictEqual(CLASSES.GLOBAL_NAMED_INSTANCE);
        });

        it('should not replace the prototype with a __proto__ field', async () =>
        {
            const result = await serializer.deserialize(CLASSES.PROTOTYPE_KEY_SERIALIZED, context) as InstanceType<typeof CLASSES.Data>;

            expect(Object.getPrototypeOf(result)).toBe(CLASSES.Data.prototype);
            expect(Object.hasOwn(result, '__proto__')).toBeFalsy();
            expect(result.a).toBe(1);
        });

        it('should ignore fields the class does not declare', async () =>
        {
            const result = await serializer.deserialize(CLASSES.UNKNOWN_FIELD_SERIALIZED, context);

            expect(Object.hasOwn(result, 'isAdmin')).toBeFalsy();
            expect(result).toStrictEqual(CLASSES.DATA_INSTANCE);
        });

        it('should ignore read-only fields', async () =>
        {
            const result = await serializer.deserialize(CLASSES.READ_ONLY_FIELD_SERIALIZED, context);

            expect(result).toStrictEqual(CLASSES.CONSTRUCTED_INSTANCE);
        });

        it('should ignore fields that are set by the constructor', async () =>
        {
            const result = await serializer.deserialize(CLASSES.CONSTRUCTOR_FIELD_SERIALIZED, context);

            expect(result).toStrictEqual(CLASSES.NESTED_INSTANCE);
        });

        it('should throw when the key only exists as a global', async () =>
        {
            const promise = serializer.deserialize(CLASSES.GLOBAL_ONLY_SERIALIZED, context);

            await expect(promise).rejects.toEqual(new ClassNotFound('Function'));
        });
    });

    describe('reflection', () =>
    {
        it('should reflect a class only once for serialization and deserialization', async () =>
        {
            const fromClass = vi.spyOn(Reflector.prototype, 'fromClass');

            const firstSerialized = await serializer.serialize(CLASSES.REFLECTED_INSTANCE, context);
            const secondSerialized = await serializer.serialize(CLASSES.REFLECTED_INSTANCE, context);
            const deserialized = await serializer.deserialize(CLASSES.REFLECTED_SERIALIZED, context);

            expect(firstSerialized).toStrictEqual(CLASSES.REFLECTED_SERIALIZED);
            expect(secondSerialized).toStrictEqual(CLASSES.REFLECTED_SERIALIZED);
            expect(deserialized).toStrictEqual(CLASSES.REFLECTED_INSTANCE);
            expect(fromClass).toHaveBeenCalledTimes(1);

            fromClass.mockRestore();
        });
    });

    describe('.deserialize(object) order', () =>
    {
        it('should deserialize the constructor arguments one after another', async () =>
        {
            recorder.clear();

            // The recorder deserializes both arguments to their order number, so b holds a number
            const result = await orderedSerializer.deserialize(ORDERING.CLASS_SERIALIZED, context) as unknown as { a: number, b: number };

            expect(result.a).toBe(1);
            expect(result.b).toBe(2);
            expect(recorder.events).toStrictEqual(ORDERING.SEQUENTIAL_EVENTS);
        });
    });
});
