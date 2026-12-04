
export default class EnvironmentFileNotFound extends Error
{
    constructor(filename: string)
    {
        super(`Environment file '${filename}' not found`);
    }
}
