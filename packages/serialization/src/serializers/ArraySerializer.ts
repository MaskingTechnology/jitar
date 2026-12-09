
import ValueSerializer from '../ValueSerializer';

import type SerializationContext from '../SerializationContext';

export default class ArraySerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof Array;
    }

    canDeserialize(value: unknown): boolean
    {
        return value instanceof Array;
    }

    async serialize(array: unknown[], context: SerializationContext): Promise<unknown[]>
    {
        const values: unknown[] = [];

        for (const value of array)
        {
            values.push(await this.serializeOther(value, context));
        }

        return values;
    }

    async deserialize(array: unknown[], context: SerializationContext): Promise<unknown[]>
    {
        return Promise.all(array.map(async (value) => this.deserializeOther(value, context)));
    }
}
