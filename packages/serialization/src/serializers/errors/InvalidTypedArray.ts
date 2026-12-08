
export default class InvalidTypedArray extends Error
{
    constructor(type: string)
    {
        super(`Invalid bytes for typed array '${type}'`);
    }
}
