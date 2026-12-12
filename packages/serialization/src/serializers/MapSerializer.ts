
import ValueSerializer from '../ValueSerializer';

import type SerializationContext from '../SerializationContext';
import type SerializedMap from '../types/serialized/SerializedMap';

export default class MapSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof Map;
    }

    canDeserialize(value: unknown): boolean
    {
        const map = value as SerializedMap;

        return map instanceof Object
            && map.serialized === true
            && map.name === 'Map'
            && map.entries instanceof Object
            && map.entries.keys instanceof Array
            && map.entries.values instanceof Array;
    }
    
    async serialize(map: Map<unknown, unknown>, context: SerializationContext): Promise<SerializedMap>
    {
        const keys: unknown[] = [];
        const values: unknown[] = [];

        for (const [key, value] of map)
        {
            keys.push(await this.serializeOther(key, context));
            values.push(await this.serializeOther(value, context));
        }

        return { serialized: true, name: 'Map', entries: { keys: keys, values: values } };
    }

    async deserialize(object: SerializedMap, context: SerializationContext): Promise<Map<unknown, unknown>>
    {
        const keys = object.entries.keys;
        const values = object.entries.values;

        const result = new Map();

        for (const [index, serializedKey] of keys.entries())
        {
            const key = await this.deserializeOther(serializedKey, context);
            const value = await this.deserializeOther(values[index], context);

            result.set(key, value);
        }

        return result;
    }
}
