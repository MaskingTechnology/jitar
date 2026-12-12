
export default class StoppingHttpServerFailed extends Error
{
    constructor(cause: unknown)
    {
        super('Stopping http server failed', { cause });
    }
}
