
import { HealthManager } from '@jitar/health';

import { sourcingManager } from './sourcingManagers.fixture';
import { VALUES } from './values.fixture';

// Has a fixed health, so it can be shared and stopped without losing its health checks
export class TestHealthManager extends HealthManager
{
    readonly #healthy: boolean;

    constructor(healthy = true)
    {
        super(sourcingManager);

        this.#healthy = healthy;
    }

    async isHealthy(): Promise<boolean>
    {
        return this.#healthy;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return new Map([[VALUES.HEALTH_CHECK_NAME, this.#healthy]]);
    }
}
