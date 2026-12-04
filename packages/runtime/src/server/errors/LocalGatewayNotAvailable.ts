
import { BadRequest } from '@jitar/errors';

export default class LocalGatewayNotAvailable extends BadRequest
{
    constructor()
    {
        super('Worker management requires a local gateway');
    }
}
