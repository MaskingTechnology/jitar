
export default class ServerRestartNotSupported extends Error
{
    constructor()
    {
        super('Restarting a stopped server is not supported');
    }
}
