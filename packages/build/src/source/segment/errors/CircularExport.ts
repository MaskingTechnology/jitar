
export default class CircularExport extends Error
{
    constructor(filename: string, key: string)
    {
        super(`Module '${filename}' has a circular export of '${key}'`);
    }
}
