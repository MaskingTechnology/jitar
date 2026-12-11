
import type HealthCheck from '../../src/interfaces/HealthCheck';

import { VALUES } from './values.fixture';

class HealthyCheck implements HealthCheck
{
    get name() { return 'good'; }

    async isHealthy(): Promise<boolean> { return true; }
}

class UnhealthyCheck implements HealthCheck
{
    get name() { return 'bad'; }

    async isHealthy(): Promise<boolean> { return false; }
}

// Uses the name of the healthy check to replace it
class DuplicateNameCheck implements HealthCheck
{
    get name() { return 'good'; }

    async isHealthy(): Promise<boolean> { return false; }
}

class ErrorHealthCheck implements HealthCheck
{
    get name() { return 'error'; }

    async isHealthy(): Promise<boolean> { throw new Error('ErrorHealthCheck'); }
}

class TimedOutHealthCheck implements HealthCheck
{
    get name() { return 'timedOut'; }

    get timeout() { return VALUES.SHORT_DURATION; }

    async isHealthy(): Promise<boolean>
    {
        return new Promise((resolve) =>
        {
            setTimeout(resolve, VALUES.LONG_DURATION);
        }).then(() => true);
    }
}

class InTimeHealthCheck implements HealthCheck
{
    get name() { return 'inTime'; }

    get timeout() { return VALUES.LONG_DURATION; }

    async isHealthy(): Promise<boolean>
    {
        return new Promise((resolve) =>
        {
            setTimeout(resolve, VALUES.SHORT_DURATION);
        }).then(() => true);
    }
}

// Misses the isHealthy function
const invalidHealthCheck = { name: 'invalid' } as unknown as HealthCheck;

// Has an isHealthy that is not a function
const nonFunctionIsHealthyCheck = { name: 'nonFunction', isHealthy: true } as unknown as HealthCheck;

// Misses the name
const noNameCheck = { isHealthy: async () => true } as unknown as HealthCheck;

// Has a name that is not a string
const nonStringNameCheck = { name: 42, isHealthy: async () => true } as unknown as HealthCheck;

export const HEALTH_CHECKS =
{
    GOOD: new HealthyCheck(),
    BAD: new UnhealthyCheck(),
    DUPLICATE_NAME: new DuplicateNameCheck(),
    ERROR: new ErrorHealthCheck(),
    TIMED_OUT: new TimedOutHealthCheck(),
    IN_TIME: new InTimeHealthCheck(),
    INVALID: invalidHealthCheck,
    NON_FUNCTION_IS_HEALTHY: nonFunctionIsHealthyCheck,
    NO_NAME: noNameCheck,
    NON_STRING_NAME: nonStringNameCheck
};
