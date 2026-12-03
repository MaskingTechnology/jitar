
export default class ModuleNotLoaded extends Error
{
    constructor(filename: string, cause: unknown)
    {
        super(`Module could not be loaded from '${filename}'`, { cause });
    }
}
