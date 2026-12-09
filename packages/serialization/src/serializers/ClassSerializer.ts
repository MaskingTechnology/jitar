
import { ESClass, ESBindingIdentifier, ESBindingRest, Reflector, type ESBindingPattern } from '@jitar/analysis';

import type SerializationContext from '../SerializationContext';
import ValueSerializer from '../ValueSerializer';
import ClassNotFound from '../errors/ClassNotFound';
import InvalidClass from '../errors/InvalidClass';
import ClassResolver from '../interfaces/ClassResolver';
import SerializableObject from '../types/serialized/SerializableObject';
import SerializedClass from '../types/serialized/SerializedClass';

const reflector = new Reflector();

export default class ClassSerializer extends ValueSerializer
{
    readonly #classResolver: ClassResolver;

    constructor(classResolver: ClassResolver)
    {
        super();

        this.#classResolver = classResolver;
    }

    canSerialize(value: unknown): boolean
    {
        return value instanceof Object
            && reflector.isClassObject(value);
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
        const model = reflector.fromClass(clazz, true);
        const parameterNames = this.#extractConstructorParameters(model);

        const name = 'class';
        const key = this.#classResolver.resolveKey(clazz);

        if (key === undefined)
        {
            throw new ClassNotFound(clazz.name);
        }

        const args: SerializableObject = await this.#serializeConstructor(model, parameterNames, object, context);
        const fields: SerializableObject = await this.#serializeFields(model, parameterNames, object, context);

        return { serialized: true, key, name, args, fields };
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

            if (excludeNames.includes(name) || model.canRead(name) === false)
            {
                // Fields set via the constructor or that can't be read are ignored.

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

        const args = await this.#deserializeConstructor(clazz, object.args, context);

        const instance = reflector.createInstance(clazz, args) as SerializableObject;

        for (const [name, fieldValue] of Object.entries(object.fields))
        {
            if (name === '__proto__')
            {
                // JSON.parse creates __proto__ as an own key, and assigning it would replace the prototype
                // of the instance (and so remove its methods).

                continue;
            }

            instance[name] = await this.deserializeOther(fieldValue, context);
        }

        return instance;
    }

    async #deserializeConstructor(clazz: Function, args: SerializableObject, context: SerializationContext): Promise<unknown[]>
    {
        const model = reflector.fromClass(clazz, true);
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
}
