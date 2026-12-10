
import { BadRequest } from '@jitar/errors';

export default class InvalidRegExp extends BadRequest
{
    constructor(source: unknown, flags: unknown)
    {
        super(`Invalid regular expression '${source}' with flags '${flags}'`);
    }
}
