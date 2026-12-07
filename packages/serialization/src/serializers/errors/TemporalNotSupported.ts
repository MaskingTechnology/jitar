
export default class TemporalNotSupported extends Error
{
    constructor(type: string)
    {
        super(`Temporal type '${type}' is not supported by this runtime`);
    }
}
