
export default class InvalidConfigurationFile extends Error
{
    constructor(filename: string)
    {
        super(`Configuration file '${filename}' is not a JSON file`);
    }
}
