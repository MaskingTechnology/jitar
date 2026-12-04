
import { VALUES } from './values.fixture';

// The health reported by the test health manager and the test remote
export const HEALTH_CHECKS =
{
    HEALTHY: new Map([[VALUES.HEALTH_CHECK_NAME, true]]),
    UNHEALTHY: new Map([[VALUES.HEALTH_CHECK_NAME, false]])
};
