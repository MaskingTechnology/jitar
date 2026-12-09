
import ValueSerializer from '../ValueSerializer';

import type SerializationContext from '../SerializationContext';
import type SerializableObject from '../types/serialized/SerializableObject';
import type SerializedObject from '../types/serialized/SerializedObject';

export default class ObjectSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return this.#isPlain(value);
    }

    canDeserialize(value: unknown): boolean
    {
        return this.#isSerialized(value)
            || this.#isRaw(value);
    }

    #isSerialized(value: unknown): value is SerializedObject
    {
        const object = value as SerializedObject;

        return object instanceof Object
            && object.serialized === true
            && object.name === 'Object'
            && this.#isPlain(object.entries);
    }

    #isRaw(value: unknown): value is SerializableObject
    {
        return this.#isPlain(value)
            && Object.hasOwn(value, 'serialized') === false;
    }

    #isPlain(value: unknown): value is SerializableObject
    {
        if (typeof value !== 'object' || value === null)
        {
            return false;
        }

        // A null prototype is a common dictionary pattern (Object.create(null)).

        const prototype = Object.getPrototypeOf(value);

        return prototype === Object.prototype
            || prototype === null;
    }

    async serialize(object: SerializableObject, context: SerializationContext): Promise<SerializedObject>
    {
        const entries: SerializableObject = {};

        for (const [key, value] of Object.entries(object))
        {
            this.#setEntry(entries, key, await this.serializeOther(value, context));
        }

        return { serialized: true, name: 'Object', entries };
    }

    async deserialize(object: SerializedObject | SerializableObject, context: SerializationContext): Promise<SerializableObject>
    {
        const entries = this.#isSerialized(object) ? object.entries : object;
        const result: SerializableObject = {};

        for (const [key, value] of Object.entries(entries))
        {
            this.#setEntry(result, key, await this.deserializeOther(value, context));
        }

        return result;
    }

    #setEntry(object: SerializableObject, key: string, value: unknown): void
    {
        Object.defineProperty(object, key, { value, writable: true, enumerable: true, configurable: true });
    }
}
