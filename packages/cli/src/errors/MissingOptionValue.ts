
export default class MissingOptionValue extends Error
{
    constructor(key: string)
    {
        super(`Missing value for option '${key}'`);
    }
}
