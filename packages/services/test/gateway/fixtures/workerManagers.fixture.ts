
import WorkerManager from '../../../src/gateway/WorkerManager';

import { REMOTE_WORKERS } from './remoteWorkers.fixture';
import { SCHEDULE_MANAGERS } from './scheduleManagers.fixture';

const scheduleManager = SCHEDULE_MANAGERS.GENERAL;

const filledManager = new WorkerManager(scheduleManager);
filledManager.addWorker(REMOTE_WORKERS.MANAGED_FIRST);
filledManager.addWorker(REMOTE_WORKERS.MANAGED_SECOND);

const reportingManager = new WorkerManager(scheduleManager);
reportingManager.addWorker(REMOTE_WORKERS.REPORTED);

const removingManager = new WorkerManager(scheduleManager);
removingManager.addWorker(REMOTE_WORKERS.REMOVED);
removingManager.addWorker(REMOTE_WORKERS.KEPT);

const readdingManager = new WorkerManager(scheduleManager);
readdingManager.addWorker(REMOTE_WORKERS.READDED);

const exposingManager = new WorkerManager(scheduleManager);
exposingManager.addWorker(REMOTE_WORKERS.EXPOSED);

// The manager has no balancer for the procedure its worker got after it was added
const growingManager = new WorkerManager(scheduleManager);
growingManager.addWorker(REMOTE_WORKERS.GROWN);
REMOTE_WORKERS.GROWN.grow();

const startingManager = new WorkerManager(SCHEDULE_MANAGERS.STARTING);

const stoppingManager = new WorkerManager(SCHEDULE_MANAGERS.STOPPING);
stoppingManager.start();

const monitoringManager = new WorkerManager(SCHEDULE_MANAGERS.MONITORING);
monitoringManager.addWorker(REMOTE_WORKERS.ACTIVE);
monitoringManager.addWorker(REMOTE_WORKERS.EXPIRED);
monitoringManager.start();

export const WORKER_MANAGERS =
{
    FILLED: filledManager,
    REPORTING: reportingManager,
    REMOVING: removingManager,
    READDING: readdingManager,
    EXPOSING: exposingManager,
    GROWING: growingManager,
    STARTING: startingManager,
    STOPPING: stoppingManager,
    MONITORING: monitoringManager
};
