
export default class ClassNotResolvable extends Error
{
    constructor(name: string)
    {
        super(`The class '${name}' could not be resolved to a key`);
    }
}
