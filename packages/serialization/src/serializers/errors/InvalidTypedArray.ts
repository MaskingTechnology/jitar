
import { BadRequest } from '@jitar/errors';

export default class InvalidTypedArray extends BadRequest
{
    constructor(type: string)
    {
        super(`Invalid bytes for typed array '${type}'`);
    }
}
