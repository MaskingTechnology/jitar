
export default class InvalidHealthCheckModule extends Error
{
    constructor(filename: string)
    {
        super(`Invalid health check in '${filename}'`);
    }
}
