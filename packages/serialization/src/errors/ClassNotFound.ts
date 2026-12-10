
import { BadRequest } from '@jitar/errors';

export default class ClassNotFound extends BadRequest
{
    constructor(name: string)
    {
        super(`The class '${name}' could not be found`);
    }
}
