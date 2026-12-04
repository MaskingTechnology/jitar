
export default class NoServiceConfigured extends Error
{
    constructor()
    {
        super('No service configured');
    }
}
