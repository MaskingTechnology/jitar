
import { BadRequest } from '@jitar/errors';

export default class InvalidClass extends BadRequest
{
    constructor(name: string)
    {
        super(`The class '${name}' is invalid`);
    }
}
