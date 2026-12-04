
export default class EnvironmentFileNotLoaded extends Error
{
    constructor(filename: string, cause: unknown)
    {
        super(`Environment file '${filename}' could not be loaded`, { cause });
    }
}
