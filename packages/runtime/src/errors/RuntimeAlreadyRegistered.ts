
export default class RuntimeAlreadyRegistered extends Error
{
    constructor()
    {
        super('Another runtime is already registered in this process, only one runtime per process is supported');
    }
}
