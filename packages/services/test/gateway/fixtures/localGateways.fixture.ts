
import LocalGateway from '../../../src/gateway/LocalGateway';
import WorkerManager from '../../../src/gateway/WorkerManager';
import States from '../../../src/common/definitions/States';

import { TestHealthManager, VALUES } from '../../fixtures';

import { REMOTE_WORKERS } from './remoteWorkers.fixture';
import { SCHEDULE_MANAGERS } from './scheduleManagers.fixture';

const url = VALUES.URL;
const trustKey = VALUES.TRUST_KEY;
const scheduleManager = SCHEDULE_MANAGERS.GENERAL;

function createGateway(healthy = true, gatewayTrustKey?: string): LocalGateway
{
    const healthManager = new TestHealthManager(healthy);
    const workerManager = new WorkerManager(scheduleManager);

    return new LocalGateway({ url, trustKey: gatewayTrustKey, healthManager, workerManager });
}

const publicGateway = createGateway();
const protectedGateway = createGateway(true, trustKey);

const startingGateway = createGateway();
const unhealthyGateway = createGateway(false);

const stoppingGateway = createGateway();
await stoppingGateway.start();

// A started worker is starting until it reports to be available
const runningGateway = createGateway();
const runningWorkerId = await runningGateway.addWorker(REMOTE_WORKERS.RUNNING);
await runningGateway.reportWorker(runningWorkerId, States.AVAILABLE);

export const LOCAL_GATEWAYS =
{
    PUBLIC: publicGateway,
    PROTECTED: protectedGateway,
    STARTING: startingGateway,
    UNHEALTHY: unhealthyGateway,
    STOPPING: stoppingGateway,
    RUNNING: runningGateway
};
