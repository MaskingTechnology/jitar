
export default class ClientRestartNotSupported extends Error
{
    constructor()
    {
        super('Restarting a stopped client is not supported, build a new client instead');
    }
}
