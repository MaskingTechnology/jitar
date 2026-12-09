
import ValueSerializer from '../ValueSerializer';
import InvalidRegExp from './errors/InvalidRegExp';

import type SerializedRegExp from '../types/serialized/SerializedRegExp';

export default class RegExpSerializer extends ValueSerializer
{
    canSerialize(value: unknown): boolean
    {
        return value instanceof RegExp;
    }

    canDeserialize(value: unknown): boolean
    {
        const regExp = value as SerializedRegExp;

        return regExp instanceof Object
            && regExp.serialized === true
            && regExp.name === 'RegExp'
            && typeof regExp.source === 'string'
            && typeof regExp.flags === 'string';
    }

    async serialize(regExp: RegExp): Promise<SerializedRegExp>
    {
        return { serialized: true, name: 'RegExp', source: regExp.source, flags: regExp.flags };
    }

    async deserialize(object: SerializedRegExp): Promise<RegExp>
    {
        try
        {
            return new RegExp(object.source, object.flags);
        }
        catch
        {
            throw new InvalidRegExp(object.source, object.flags);
        }
    }
}
