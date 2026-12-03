
import { Forbidden } from '@jitar/errors';

export default class InvalidLocation extends Forbidden
{
    constructor(path: string)
    {
        super(`Invalid location '${path}'`);
    }
}
