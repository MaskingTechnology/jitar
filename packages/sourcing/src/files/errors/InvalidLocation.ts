
import { Forbidden } from '@jitar/errors';

export default class InvalidLocation extends Forbidden
{
    constructor(location: string)
    {
        super(`Invalid location '${location}'`);
    }
}
