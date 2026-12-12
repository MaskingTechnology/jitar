
import { ServerError } from '@jitar/errors';
import { HealthManager } from '@jitar/health';

import { HEALTH_CHECKS } from './healthChecks.fixture';
import { sourcingManager } from './sourcingManagers.fixture';

type Options =
{
    healthy?: boolean;
    failStart?: boolean;
    failCheck?: boolean;
    failStop?: boolean;
};

// Has a fixed health, so it can be shared and stopped without losing its health checks
export class TestHealthManager extends HealthManager
{
    readonly #healthy: boolean;
    readonly #failStart: boolean;
    readonly #failCheck: boolean;
    readonly #failStop: boolean;

    constructor(options: Options = {})
    {
        super(sourcingManager);

        this.#healthy = options.healthy ?? true;
        this.#failStart = options.failStart ?? false;
        this.#failCheck = options.failCheck ?? false;
        this.#failStop = options.failStop ?? false;
    }

    async start(): Promise<void>
    {
        if (this.#failStart)
        {
            throw new ServerError();
        }

        return super.start();
    }

    async stop(): Promise<void>
    {
        if (this.#failStop)
        {
            throw new ServerError();
        }

        return super.stop();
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
        return new Map(this.#healthy ? HEALTH_CHECKS.HEALTHY : HEALTH_CHECKS.UNHEALTHY);
    }
}
