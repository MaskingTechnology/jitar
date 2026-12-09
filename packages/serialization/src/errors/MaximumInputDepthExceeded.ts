
import { BadRequest } from '@jitar/errors';

export default class MaximumInputDepthExceeded extends BadRequest
{
    constructor(maximumDepth: number)
    {
        super(`Maximum input depth of '${maximumDepth}' exceeded`);
    }
}
