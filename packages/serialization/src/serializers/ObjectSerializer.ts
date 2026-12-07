
import type SerializationContext from '../SerializationContext';
import ValueSerializer from '../ValueSerializer';
import type SerializableObject from '../types/serialized/SerializableObject';
import type SerializedObject from '../types/serialized/SerializedObject';

export default class ObjectSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof Object
            && value.constructor === Object;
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
            && object.entries instanceof Object
            && object.entries.constructor === Object;
    }

    #isRaw(value: unknown): value is SerializableObject
    {
        return value instanceof Object
            && value.constructor === Object
            && Object.hasOwn(value, 'serialized') === false;
    }

    async serialize(object: SerializableObject, context: SerializationContext): Promise<SerializedObject>
    {
        const entries: SerializableObject = {};

        for (const key in object)
        {
            const value = object[key];

            entries[key] = await this.serializeOther(value, context);
        }

        return { serialized: true, name: 'Object', entries };
    }

    async deserialize(object: SerializedObject | SerializableObject, context: SerializationContext): Promise<SerializableObject>
    {
        const entries = this.#isSerialized(object) ? object.entries : object;
        const result: SerializableObject = {};

        for (const key in entries)
        {
            const value = entries[key];

            result[key] = await this.deserializeOther(value, context);
        }

        return result;
    }
}
