
export default class UnknownOption extends Error
{
    constructor(commandName: string, key: string)
    {
        super(`Unknown option '${key}' for command '${commandName}'. Use 'jitar help ${commandName}' to list its options`);
    }
}
