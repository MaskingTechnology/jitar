
import { BadRequest } from '@jitar/errors';

export default class InvalidBigIntString extends BadRequest
{
    constructor(bigIntString: string)
    {
        super(`Invalid BigInt string '${bigIntString}'`);
    }
}
