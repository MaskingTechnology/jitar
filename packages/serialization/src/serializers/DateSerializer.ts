
import ValueSerializer from '../ValueSerializer';
import InvalidDateString from './errors/InvalidDateString';

import type SerializedDate from '../types/serialized/SerializedDate';

export default class DateSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof Date;
    }

    canDeserialize(value: unknown): boolean
    {
        const date = value as SerializedDate;
        
        return date instanceof Object
            && date.serialized === true
            && date.name === 'Date'
            && (typeof date.value === 'string' || date.value === null);
    }

    async serialize(date: Date): Promise<SerializedDate>
    {
        // An invalid date is a regular value (for example from parsing user input), but has no ISO string.

        const value = Number.isNaN(date.getTime()) ? null : date.toISOString();

        return { serialized: true, name: 'Date', value };
    }

    async deserialize(object: SerializedDate): Promise<Date>
    {
        if (object.value === null)
        {
            return new Date(Number.NaN);
        }

        const date = new Date(object.value);
        
        if (date.toString() === 'Invalid Date')
        {
            throw new InvalidDateString(object.value);
        }

        return date;
    }
}
