
import { BadRequest } from '@jitar/errors';

export default class InvalidDateString extends BadRequest
{
    constructor(dateString: string)
    {
        super(`Invalid date string '${dateString}'`);
    }
}
