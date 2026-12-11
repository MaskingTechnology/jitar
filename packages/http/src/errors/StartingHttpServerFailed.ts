
export default class StartingHttpServerFailed extends Error
{
    constructor(cause: unknown)
    {
        super('Starting http server failed', { cause });
    }
}
