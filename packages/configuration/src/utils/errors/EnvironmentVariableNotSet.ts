
export default class EnvironmentVariableNotSet extends Error
{
    constructor(placeholder: string, filename: string)
    {
        super(`Environment variable for '${placeholder}' in '${filename}' is not set`);
    }
}
