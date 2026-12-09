
import { BadRequest } from '@jitar/errors';

export default class InvalidUrlString extends BadRequest
{
    constructor(urlString: string)
    {
        super(`Invalid URL string '${urlString}'`);
    }
}
