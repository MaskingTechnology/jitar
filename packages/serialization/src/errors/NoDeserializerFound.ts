
import { BadRequest } from '@jitar/errors';

export default class NoDeserializerFound extends BadRequest
{
    constructor(type: string)
    {
        super(`No deserializer found for value of type '${type}'`);
    }
}
