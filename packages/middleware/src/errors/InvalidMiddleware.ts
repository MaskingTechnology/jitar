
export default class InvalidMiddleware extends Error
{
    constructor()
    {
        super('Invalid middleware');
    }
}
