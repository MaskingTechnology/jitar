
export default class FileNotLoaded extends Error
{
    constructor(filename: string, cause: unknown)
    {
        super(`Failed to load segment file '${filename}'`, { cause });
    }
}
