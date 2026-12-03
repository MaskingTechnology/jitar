
export default class ModuleNotLoaded extends Error
{
    constructor(specifier: string, cause: unknown)
    {
        super(`Module could not be loaded from '${specifier}'`, { cause });
    }
}
