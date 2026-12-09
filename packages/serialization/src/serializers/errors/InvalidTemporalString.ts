
import { BadRequest } from '@jitar/errors';

export default class InvalidTemporalString extends BadRequest
{
    constructor(type: string, temporalString: string)
    {
        super(`Invalid temporal ${type} string '${temporalString}'`);
    }
}
