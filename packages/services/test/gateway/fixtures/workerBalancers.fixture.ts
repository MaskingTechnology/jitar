
import WorkerBalancer from '../../../src/gateway/WorkerBalancer';

import { REMOTE_WORKERS } from './remoteWorkers.fixture';

const emptyBalancer = new WorkerBalancer();

const roundRobinBalancer = new WorkerBalancer();
roundRobinBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);
roundRobinBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_SECOND);

const mixedBalancer = new WorkerBalancer();
mixedBalancer.addWorker(REMOTE_WORKERS.UNAVAILABLE);
mixedBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);

const unavailableBalancer = new WorkerBalancer();
unavailableBalancer.addWorker(REMOTE_WORKERS.UNAVAILABLE);

const addingBalancer = new WorkerBalancer();

const removingBalancer = new WorkerBalancer();
removingBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);
removingBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_SECOND);

const exposingBalancer = new WorkerBalancer();
exposingBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);

const runningBalancer = new WorkerBalancer();
runningBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);

export const WORKER_BALANCERS =
{
    EMPTY: emptyBalancer,
    ROUND_ROBIN: roundRobinBalancer,
    MIXED: mixedBalancer,
    UNAVAILABLE: unavailableBalancer,
    ADDING: addingBalancer,
    REMOVING: removingBalancer,
    EXPOSING: exposingBalancer,
    RUNNING: runningBalancer
};
