
import { ESClass, ESBindingIdentifier, ESBindingRest, Reflector, type ESBindingPattern } from '@jitar/analysis';

import ValueSerializer from '../ValueSerializer';
import ClassNotFound from '../errors/ClassNotFound';
import ClassNotResolvable from '../errors/ClassNotResolvable';
import InvalidClass from '../errors/InvalidClass';

import type SerializationContext from '../SerializationContext';
import type ClassResolver from '../interfaces/ClassResolver';
import type SerializableObject from '../types/serialized/SerializableObject';
import type SerializedClass from '../types/serialized/SerializedClass';

const reflector = new Reflector();

type ClassModel =
{
    model: ESClass;
    parameterNames: (string | undefined)[];
};

export default class ClassSerializer extends ValueSerializer
{
    readonly #classResolver: ClassResolver;

    // Reflecting a class parses its source (and that of every parent), and checking for a class converts
    // the constructor to a string. Both are on the path of every remote call, so they're done once per class.
    // The maps are weak, so a class that is no longer used can still be garbage collected.
    readonly #classChecks = new WeakMap<Function, boolean>();
    readonly #classModels = new WeakMap<Function, ClassModel>();

    constructor(classResolver: ClassResolver)
    {
        super();

        this.#classResolver = classResolver;
    }

    canSerialize(value: unknown): boolean
    {
        if ((value instanceof Object) === false)
        {
            return false;
        }

        const clazz: unknown = value.constructor;

        if ((clazz instanceof Function) === false)
        {
            return false;
        }

        return this.#isClass(clazz);
    }

    canDeserialize(value: unknown): boolean
    {
        const object = value as SerializedClass;

        return object instanceof Object
            && object.serialized === true
            && object.name === 'class'
            && typeof object.key === 'string'
            && object.args instanceof Object
            && object.args.constructor === Object
            && object.fields instanceof Object
            && object.fields.constructor === Object;
    }

    async serialize(object: object, context: SerializationContext): Promise<SerializedClass>
    {
        const clazz = reflector.getClass(object);
        const { model, parameterNames } = this.#getClassModel(clazz);

        const name = 'class';
        const key = this.#classResolver.resolveKey(clazz);

        if (key === undefined)
        {
            throw new ClassNotResolvable(clazz.name);
        }

        const args: SerializableObject = await this.#serializeConstructor(model, parameterNames, object, context);
        const fields: SerializableObject = await this.#serializeFields(model, parameterNames, object, context);

        return { serialized: true, key, name, args, fields };
    }

    #isClass(clazz: Function): boolean
    {
        let isClass = this.#classChecks.get(clazz);

        if (isClass === undefined)
        {
            isClass = reflector.isClass(clazz);

            this.#classChecks.set(clazz, isClass);
        }

        return isClass;
    }

    #getClassModel(clazz: Function): ClassModel
    {
        let classModel = this.#classModels.get(clazz);

        if (classModel === undefined)
        {
            const model = reflector.fromClass(clazz, true);
            const parameterNames = this.#extractConstructorParameters(model);

            classModel = { model, parameterNames };

            this.#classModels.set(clazz, classModel);
        }

        return classModel;
    }

    #extractConstructorParameters(model: ESClass): (string | undefined)[]
    {
        const constructor = model.construct;
        const parameters = constructor?.parameters ?? [];

        return parameters.map(parameter => this.#getParameterName(parameter.binding));
    }

    #getParameterName(binding: ESBindingPattern): string | undefined
    {
        // A rest parameter is named after its identifier. A destructured parameter
        // has no single name, so it can't be matched with a readable member.

        const target = binding instanceof ESBindingRest ? binding.argument : binding;

        return target instanceof ESBindingIdentifier ? target.identifier : undefined;
    }

    async #serializeConstructor(model: ESClass, includeNames: (string | undefined)[], object: object, context: SerializationContext): Promise<SerializableObject>
    {
        const args: SerializableObject = {};

        for (const [index, name] of includeNames.entries())
        {
            // Constructor parameters that can't be read make it impossible to fully reconstruct the object.

            const value = name !== undefined && model.canRead(name)
                ? await this.serializeOther((object as SerializableObject)[name], context)
                : undefined;

            const key = index.toString();

            args[key] = value;
        }

        return args;
    }

    async #serializeFields(model: ESClass, excludeNames: (string | undefined)[], object: object, context: SerializationContext): Promise<SerializableObject>
    {
        const fields: SerializableObject = {};

        for (const property of model.writable)
        {
            const name = property.key;

            if (this.#isSerializableField(model, excludeNames, name) === false)
            {
                continue;
            }

            fields[name] = await this.serializeOther((object as SerializableObject)[name], context);
        }

        return fields;
    }

    async deserialize(object: SerializedClass, context: SerializationContext): Promise<SerializableObject>
    {
        // Classes are only resolved through the resolver, never from the global scope. A key from
        // the input could otherwise construct any global (like Function), or shadow an application class.

        const clazz: unknown = this.#classResolver.resolveClass(object.key);

        if (clazz === undefined)
        {
            throw new ClassNotFound(object.key);
        }
        else if ((clazz instanceof Function) === false)
        {
            throw new InvalidClass(object.key);
        }

        const { model, parameterNames } = this.#getClassModel(clazz);

        const args = await this.#deserializeConstructor(model, object.args, context);

        const instance = reflector.createInstance(clazz, args) as SerializableObject;

        await this.#deserializeFields(model, parameterNames, object.fields, instance, context);

        return instance;
    }

    async #deserializeFields(model: ESClass, excludeNames: (string | undefined)[], fields: SerializableObject, instance: SerializableObject, context: SerializationContext): Promise<void>
    {
        for (const [name, fieldValue] of Object.entries(fields))
        {
            if (this.#isSerializableField(model, excludeNames, name) === false)
            {
                // The input can contain any key, so only the fields serialization writes are assigned. Any other
                // key (unknown, read-only, a constructor parameter or __proto__) is ignored, so a client can't
                // add properties (mass assignment), and fields of an older or newer class version don't break the call.

                continue;
            }

            instance[name] = await this.deserializeOther(fieldValue, context);
        }
    }

    async #deserializeConstructor(model: ESClass, args: SerializableObject, context: SerializationContext): Promise<unknown[]>
    {
        const constructor = model.construct;
        const parameters = constructor?.parameters ?? [];

        const promises = parameters.map((_, index) =>
        {
            const key = index.toString();
            const value = args[key];

            return this.deserializeOther(value, context);
        });

        const values = await Promise.all(promises);
        const lastParameter = parameters.at(-1);

        if (lastParameter?.binding instanceof ESBindingRest)
        {
            // A rest parameter is serialized as a single array, but needs to be
            // passed to the constructor as separate arguments.

            const restValues = values.pop();

            if (restValues instanceof Array)
            {
                values.push(...restValues);
            }
        }

        return values;
    }

    #isSerializableField(model: ESClass, excludeNames: (string | undefined)[], name: string): boolean
    {
        // Fields set via the constructor or that can't be read and written are not serialized.

        return model.canWrite(name)
            && model.canRead(name)
            && excludeNames.includes(name) === false;
    }
}
