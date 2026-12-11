
export default class HttpServerRestartNotSupported extends Error
{
    constructor()
    {
        super('Restarting a stopped http server is not supported');
    }
}
