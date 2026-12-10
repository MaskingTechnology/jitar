
import { BadRequest } from '@jitar/errors';

export default class InvalidTemporalString extends BadRequest
{
    constructor(type: string, temporalString: string)
    {
        super(`Invalid Temporal '${type}' string '${temporalString}'`);
    }
}
