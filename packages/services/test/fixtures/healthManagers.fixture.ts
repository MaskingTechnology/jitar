
import { ServerError } from '@jitar/errors';
import { HealthManager } from '@jitar/health';

import { sourcingManager } from './sourcingManagers.fixture';
import { VALUES } from './values.fixture';

// Has a fixed health, so it can be shared and stopped without losing its health checks
export class TestHealthManager extends HealthManager
{
    readonly #healthy: boolean;
    readonly #failCheck: boolean;

    constructor(healthy = true, failCheck = false)
    {
        super(sourcingManager);

        this.#healthy = healthy;
        this.#failCheck = failCheck;
    }

    async isHealthy(): Promise<boolean>
    {
        if (this.#failCheck)
        {
            throw new ServerError();
        }

        return this.#healthy;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return new Map([[VALUES.HEALTH_CHECK_NAME, this.#healthy]]);
    }
}
