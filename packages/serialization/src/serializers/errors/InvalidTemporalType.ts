
import { BadRequest } from '@jitar/errors';

export default class InvalidTemporalType extends BadRequest
{
    constructor(type: string)
    {
        super(`Invalid Temporal type '${type}'`);
    }
}
