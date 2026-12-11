
export default class InvalidWorkerId extends Error
{
    constructor(id?: unknown)
    {
        super(`Invalid worker id: ${id}`);
    }
}
