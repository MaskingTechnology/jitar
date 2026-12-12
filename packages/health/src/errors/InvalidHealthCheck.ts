
export default class InvalidHealthCheck extends Error
{
    constructor()
    {
        super('Invalid health check');
    }
}
