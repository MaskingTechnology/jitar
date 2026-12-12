
export default class ServiceUnavailable extends Error
{
    constructor(message = 'Service unavailable')
    {
        super(message);
    }
}
