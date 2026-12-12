
import LocalGateway from '../../../src/gateway/LocalGateway';
import WorkerManager from '../../../src/gateway/WorkerManager';

import { TestHealthManager, VALUES } from '../../fixtures';

import { REMOTE_WORKERS } from './remoteWorkers.fixture';
import { SCHEDULE_MANAGERS } from './scheduleManagers.fixture';

const url = VALUES.URL;
const trustKey = VALUES.TRUST_KEY;
const scheduleManager = SCHEDULE_MANAGERS.GENERAL;

function createGateway(healthy = true, gatewayTrustKey?: string): LocalGateway
{
    const healthManager = new TestHealthManager({ healthy });
    const workerManager = new WorkerManager(scheduleManager);

    return new LocalGateway({ url, trustKey: gatewayTrustKey, healthManager, workerManager });
}

const publicGateway = createGateway();
const protectedGateway = createGateway(true, trustKey);

const startingGateway = createGateway();
const unhealthyGateway = createGateway(false);

// Its health check fails after the worker monitor has started
const failingStartGateway = new LocalGateway({
    url,
    healthManager: new TestHealthManager({ failCheck: true }),
    workerManager: new WorkerManager(SCHEDULE_MANAGERS.FAILING_START)
});

// Its health manager fails to stop after the worker monitor has stopped
const failingStopGateway = new LocalGateway({
    url,
    healthManager: new TestHealthManager({ failStop: true }),
    workerManager: new WorkerManager(SCHEDULE_MANAGERS.FAILING_STOP)
});
await failingStopGateway.start();

const stoppingGateway = createGateway();
await stoppingGateway.start();

// An added worker is available right away, without reporting first
const runningGateway = createGateway();
await runningGateway.addWorker(REMOTE_WORKERS.RUNNING);

export const LOCAL_GATEWAYS =
{
    PUBLIC: publicGateway,
    PROTECTED: protectedGateway,
    STARTING: startingGateway,
    UNHEALTHY: unhealthyGateway,
    FAILING_START: failingStartGateway,
    FAILING_STOP: failingStopGateway,
    STOPPING: stoppingGateway,
    RUNNING: runningGateway
};
