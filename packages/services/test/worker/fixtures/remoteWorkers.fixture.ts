
import RemoteWorker from '../../../src/worker/RemoteWorker';
import States from '../../../src/common/definitions/States';

import { VALUES } from '../../fixtures';

import { REMOTES } from './remotes.fixture';

const url = VALUES.URL;
const trustKey = VALUES.TRUST_KEY;
const procedureNames = new Set<string>(['first', 'second']);

const generalWorker = new RemoteWorker({ url, trustKey, procedureNames, remote: REMOTES.WORKER });
await generalWorker.reportState(States.AVAILABLE);

const publicWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.WORKER });

const startingWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.STARTING_WORKER });

const stoppingWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.STOPPING_WORKER });
await stoppingWorker.start();

// The thresholds of zero make it stopped on its first update, while its remote is still connected
const degradedWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.DEGRADED_WORKER, unavailableThreshold: 0, stoppedThreshold: 0 });
await degradedWorker.start();
await degradedWorker.updateState();

// The names change after construction, which must not change the worker
const changedProcedureNames = new Set<string>(['first']);
const copyingWorker = new RemoteWorker({ url, procedureNames: changedProcedureNames, remote: REMOTES.WORKER });
changedProcedureNames.add('changed');

const unhealthyWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.UNHEALTHY_WORKER });

const reportingWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.WORKER });

// The thresholds of zero make it stopped when updated
const expiredWorker = new RemoteWorker({ url, procedureNames, remote: REMOTES.WORKER, unavailableThreshold: 0, stoppedThreshold: 0 });
await expiredWorker.reportState(States.AVAILABLE);

export const REMOTE_WORKERS =
{
    GENERAL: generalWorker,
    PUBLIC: publicWorker,
    STARTING: startingWorker,
    STOPPING: stoppingWorker,
    DEGRADED: degradedWorker,
    COPYING: copyingWorker,
    UNHEALTHY: unhealthyWorker,
    REPORTING: reportingWorker,
    EXPIRED: expiredWorker
};
