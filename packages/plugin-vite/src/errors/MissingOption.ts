
export default class MissingOption extends Error
{
    constructor(name: string)
    {
        super(`The option '${name}' is missing in the configuration of the Jitar plugin for Vite`);
    }
}
