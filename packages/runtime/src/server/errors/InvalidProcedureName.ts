
import { BadRequest } from '@jitar/errors';

export default class InvalidProcedureName extends BadRequest
{
    constructor(fqn: string)
    {
        super(`Invalid procedure name '${fqn}'`);
    }
}
