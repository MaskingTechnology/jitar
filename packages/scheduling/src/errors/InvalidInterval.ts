
import TimeoutLimits from '../definitions/TimeoutLimits';

export default class InvalidInterval extends Error
{
    constructor(name: string, interval: number)
    {
        super(`Invalid interval '${interval}' for scheduled task '${name}', it must be a whole number from ${TimeoutLimits.MINIMUM} to ${TimeoutLimits.MAXIMUM}`);
    }
}
