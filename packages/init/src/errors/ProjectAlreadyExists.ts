
export default class ProjectAlreadyExists extends Error
{
    constructor(location: string)
    {
        super(`Project folder '${location}' already exists and is not empty`);
    }
}
