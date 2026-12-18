
import type { HealthCheck } from 'jitar';

import maintenance from './maintenance';

// A worker reports its health to the gateway every second in this example (the default is
// every 5 seconds). While a health check fails, the gateway doesn't send requests to the worker.

class MaintenanceHealthCheck implements HealthCheck
{
    get name() { return 'available'; }

    async isHealthy(): Promise<boolean>
    {
        return maintenance.active === false;
    }
}

const instance = new MaintenanceHealthCheck();

export default instance;
