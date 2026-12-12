
export default class DuplicateImplementation extends Error
{
    constructor(fqn: string, version: string)
    {
        super(`Procedure '${fqn}' has a duplicate implementation with version '${version}'`);
    }
}
