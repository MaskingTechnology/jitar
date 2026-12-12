
export default class InvalidAccessLevel extends Error
{
    constructor(filename: string, importKey: string, access: string)
    {
        super(`Implementation '${importKey}' of module '${filename}' has an invalid access level '${access}'`);
    }
}
