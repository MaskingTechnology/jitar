
import type SerializationContext from '../SerializationContext';
import ValueSerializer from '../ValueSerializer';
import SerializableObject from '../types/serialized/SerializableObject';
import SerializedObject from '../types/serialized/SerializedObject';

export default class ObjectSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof Object
            && value.constructor === Object;
    }

    canDeserialize(value: unknown): boolean
    {
        return value instanceof Object
            && value.constructor === Object;
    }
    
    async serialize(object: SerializableObject, context: SerializationContext): Promise<SerializedObject>
    {
        const result: SerializedObject = {};

        for (const key in object)
        {
            const value = object[key];

            result[key] = await this.serializeOther(value, context);
        }

        return result;
    }

    async deserialize(object: SerializedObject, context: SerializationContext): Promise<SerializableObject>
    {
        const result: SerializableObject = {};

        for (const key in object)
        {
            const value = object[key];

            result[key] = await this.deserializeOther(value, context);
        }

        return result;
    }
}
