
import { BadRequest } from '@jitar/errors';

export default class MissingProcedureName extends BadRequest
{
    constructor()
    {
        super('Missing procedure name');
    }
}
