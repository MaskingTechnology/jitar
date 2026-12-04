
export default class ConfigurationFileNotFound extends Error
{
    constructor(filename: string)
    {
        super(`Configuration file '${filename}' not found`);
    }
}
