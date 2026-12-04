
export default class InvalidConfigurationContent extends Error
{
    constructor(filename: string, cause: unknown)
    {
        super(`Configuration file '${filename}' does not contain valid JSON`, { cause });
    }
}
