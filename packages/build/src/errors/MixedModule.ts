
export default class MixedModule extends Error
{
    constructor(filename: string)
    {
        super(`Module '${filename}' contains both local and remote procedures, place them in separate modules`);
    }
}
