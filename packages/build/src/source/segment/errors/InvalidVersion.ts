
export default class InvalidVersion extends Error
{
    constructor(filename: string, importKey: string, version: string)
    {
        super(`Implementation '${importKey}' of module '${filename}' has an invalid version '${version}'`);
    }
}
