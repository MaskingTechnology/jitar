
import { BadRequest } from '@jitar/errors';

export default class InvalidBufferString extends BadRequest
{
    constructor(bufferString: string)
    {
        super(`Invalid Buffer string '${bufferString}'`);
    }
}
