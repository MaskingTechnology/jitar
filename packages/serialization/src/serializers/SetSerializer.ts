
import ValueSerializer from '../ValueSerializer';

import type SerializationContext from '../SerializationContext';
import type SerializedSet from '../types/serialized/SerializedSet';

export default class SetSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof Set;
    }

    canDeserialize(value: unknown): boolean
    {
        const set = value as SerializedSet;

        return set instanceof Object
            && set.serialized === true
            && set.name === 'Set'
            && set.values instanceof Array;
    }

    async serialize(set: Set<unknown>, context: SerializationContext): Promise<SerializedSet>
    {
        const values: unknown[] = [];

        for (const value of set.values())
        {
            values.push(await this.serializeOther(value, context));
        }

        return { serialized: true, name: 'Set', values: values };
    }

    async deserialize(object: SerializedSet, context: SerializationContext): Promise<Set<unknown>>
    {
        const set = new Set<unknown>();

        for (const value of object.values)
        {
            set.add(await this.deserializeOther(value, context));
        }

        return set;
    }
}
