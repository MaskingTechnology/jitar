
export default class InvalidMiddlewareModule extends Error
{
    constructor(filename: string)
    {
        super(`Invalid middleware in '${filename}'`);
    }
}
