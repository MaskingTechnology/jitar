
export default class EnvironmentVariableNotSet extends Error
{
    constructor(name: string, filename: string)
    {
        super(`Environment variable '${name}' used in '${filename}' is not set`);
    }
}
