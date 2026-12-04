
import { ServiceUnavailable } from '@jitar/errors';

export default class ServerNotStarted extends ServiceUnavailable
{
    constructor()
    {
        super('Server is not started');
    }
}
