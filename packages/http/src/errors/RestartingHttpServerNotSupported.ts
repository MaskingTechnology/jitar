
export default class RestartingHttpServerNotSupported extends Error
{
    constructor()
    {
        super('Restarting a stopped http server is not supported');
    }
}
