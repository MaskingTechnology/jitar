
export default class UnknownTemplate extends Error
{
    constructor(templateName: string, availableNames: string[])
    {
        super(`Unknown template '${templateName}', available templates: ${availableNames.join(', ')}`);
    }
}
