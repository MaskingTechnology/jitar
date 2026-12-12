
import RemoteWorker from '../../../src/worker/RemoteWorker';
import States from '../../../src/common/definitions/States';

import { VALUES } from '../../fixtures';

import { REMOTES } from './remotes.fixture';

// Gets another procedure after it was added, like a worker that loads a segment later
class GrowingWorker extends RemoteWorker
{
    #procedureNames = ['first'];

    grow(): void
    {
        this.#procedureNames = ['first', 'third'];
    }

    getProcedureNames(): string[]
    {
        return [...this.#procedureNames];
    }
}

const url = VALUES.URL;
const remote = REMOTES.WORKER;

const noProcedureNames = new Set<string>();
const firstProcedureNames = new Set<string>(['first']);
const firstAndSecondProcedureNames = new Set<string>(['first', 'second']);

// Workers for adding to gateways

const emptyWorker = new RemoteWorker({ url, procedureNames: noProcedureNames, remote });
const trustedWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote, trustKey: VALUES.TRUST_KEY });
const untrustedWorker = new RemoteWorker({ url, procedureNames: noProcedureNames, remote, trustKey: VALUES.INVALID_TRUST_KEY });

// Separate trusted workers, so the report and remove tests don't affect each other
const reportingWorker = new RemoteWorker({ url, procedureNames: noProcedureNames, remote, trustKey: VALUES.TRUST_KEY });
const removingWorker = new RemoteWorker({ url, procedureNames: noProcedureNames, remote, trustKey: VALUES.TRUST_KEY });

const runningWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });

// Workers for balancing

const availableFirstWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
await availableFirstWorker.reportState(States.AVAILABLE);

const availableSecondWorker = new RemoteWorker({ url, procedureNames: firstAndSecondProcedureNames, remote });
await availableSecondWorker.reportState(States.AVAILABLE);

const unavailableWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
await unavailableWorker.reportState(States.UNAVAILABLE);

// Workers for managing (a manager assigns an id to each worker it adds)

const managedFirstWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
await managedFirstWorker.reportState(States.AVAILABLE);

const managedSecondWorker = new RemoteWorker({ url, procedureNames: firstAndSecondProcedureNames, remote });
await managedSecondWorker.reportState(States.AVAILABLE);

const reportedWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
const removedWorker = new RemoteWorker({ url, procedureNames: firstAndSecondProcedureNames, remote });
const keptWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
const readdedWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
const exposedWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
const grownWorker = new GrowingWorker({ url, procedureNames: firstProcedureNames, remote });

// Reported recently, so it stays available when monitored
const activeWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote });
await activeWorker.reportState(States.AVAILABLE);

// The thresholds of zero make it stopped when monitored, and it is started, so its remote is connected
const expiredWorker = new RemoteWorker({ url, procedureNames: firstProcedureNames, remote: REMOTES.EXPIRED_WORKER, unavailableThreshold: 0, stoppedThreshold: 0 });
await expiredWorker.start();

export const REMOTE_WORKERS =
{
    EMPTY: emptyWorker,
    TRUSTED: trustedWorker,
    UNTRUSTED: untrustedWorker,
    REPORTING: reportingWorker,
    REMOVING: removingWorker,
    RUNNING: runningWorker,
    AVAILABLE_FIRST: availableFirstWorker,
    AVAILABLE_SECOND: availableSecondWorker,
    UNAVAILABLE: unavailableWorker,
    MANAGED_FIRST: managedFirstWorker,
    MANAGED_SECOND: managedSecondWorker,
    REPORTED: reportedWorker,
    REMOVED: removedWorker,
    KEPT: keptWorker,
    READDED: readdedWorker,
    EXPOSED: exposedWorker,
    GROWN: grownWorker,
    ACTIVE: activeWorker,
    EXPIRED: expiredWorker
};
