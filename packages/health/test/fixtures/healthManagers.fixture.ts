
import HealthManager from '../../src/HealthManager';
import type HealthCheck from '../../src/interfaces/HealthCheck';

import { HEALTH_CHECKS } from './healthChecks.fixture';
import { moduleImporter } from './moduleImporter.fixture';
import { FILENAMES } from './modules.fixture';
import { VALUES } from './values.fixture';

// Fails on clearing the health checks to test the rollback of stop()
class TestHealthManager extends HealthManager
{
    override clearHealthChecks(): void
    {
        throw VALUES.CLEAR_ERROR;
    }
}

function createManager(healthChecks: HealthCheck[] = [], healthCheckFiles: string[] = []): HealthManager
{
    const manager = new HealthManager(moduleImporter, healthCheckFiles);

    healthChecks.forEach(healthCheck => manager.addHealthCheck(healthCheck));

    return manager;
}

// The lifecycle is one-shot and checks can be added, so every test builds its own manager
export const HEALTH_MANAGERS =
{
    EMPTY: () => createManager(),
    GOOD: () => createManager([HEALTH_CHECKS.GOOD]),
    BAD: () => createManager([HEALTH_CHECKS.BAD]),
    ERROR: () => createManager([HEALTH_CHECKS.ERROR]),
    TIMED_OUT: () => createManager([HEALTH_CHECKS.TIMED_OUT]),
    IN_TIME: () => createManager([HEALTH_CHECKS.IN_TIME]),
    MIXED: () => createManager([HEALTH_CHECKS.GOOD, HEALTH_CHECKS.BAD, HEALTH_CHECKS.ERROR, HEALTH_CHECKS.TIMED_OUT, HEALTH_CHECKS.IN_TIME]),
    CONFIGURED: () => createManager([], [FILENAMES.GOOD, FILENAMES.BAD]),
    MISSING_FILE: () => createManager([], [FILENAMES.MISSING]),
    INVALID_FILE: () => createManager([], [FILENAMES.INVALID]),
    NO_DEFAULT_FILE: () => createManager([], [FILENAMES.NO_DEFAULT]),
    PARTIALLY_INVALID_FILE: () => createManager([HEALTH_CHECKS.BAD], [FILENAMES.GOOD, FILENAMES.INVALID]),
    FAILING_STOP: () => new TestHealthManager(moduleImporter)
};
