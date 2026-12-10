
export default class CyclicReferenceFound extends Error
{
    constructor(type: string)
    {
        super(`Cyclic reference found in value of type '${type}'`);
    }
}
