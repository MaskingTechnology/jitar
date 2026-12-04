
export default class MultipleServicesConfigured extends Error
{
    constructor(serviceTypes: string[])
    {
        const names = serviceTypes.map(type => `'${type}'`).join(', ');

        super(`A service configuration can only have one service type (found ${names})`);
    }
}
