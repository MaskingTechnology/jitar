
import { BadRequest } from '@jitar/errors';

export default class InvalidWorkerState extends BadRequest
{
    constructor(state: string)
    {
        super(`Invalid worker state '${state}'`);
    }
}
