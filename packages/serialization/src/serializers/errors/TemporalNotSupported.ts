
import { NotImplemented } from '@jitar/errors';

export default class TemporalNotSupported extends NotImplemented
{
    constructor(type: string)
    {
        super(`Temporal type '${type}' is not supported by this runtime`);
    }
}
