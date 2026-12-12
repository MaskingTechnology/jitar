
import { Forbidden } from '@jitar/errors';

export default class InvalidPath extends Forbidden
{
    constructor(path: string)
    {
        super(`Invalid path '${path}'`);
    }
}
