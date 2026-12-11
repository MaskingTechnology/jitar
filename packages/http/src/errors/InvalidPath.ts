
import { BadRequest } from '@jitar/errors';

export default class InvalidPath extends BadRequest
{
    constructor(path: string)
    {
        super(`Invalid path '${path}'`);
    }
}
