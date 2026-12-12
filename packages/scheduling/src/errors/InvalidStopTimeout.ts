
import TimeoutLimits from '../definitions/TimeoutLimits';

export default class InvalidStopTimeout extends Error
{
    constructor(stopTimeout: number)
    {
        super(`Invalid stop timeout '${stopTimeout}', it must be a whole number from ${TimeoutLimits.MINIMUM} to ${TimeoutLimits.MAXIMUM}`);
    }
}
