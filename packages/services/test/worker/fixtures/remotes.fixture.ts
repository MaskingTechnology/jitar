
import { TestRemote, VALUES } from '../../fixtures';

import { DATES } from './dates.fixture';

export const REMOTES =
{
    // For local workers (the remote of their gateway)
    GATEWAY: new TestRemote({ result: DATES.SERIALIZED }),
    PUBLIC_GATEWAY: new TestRemote(),
    REGISTERING_GATEWAY: new TestRemote(),
    NOT_REGISTERING_GATEWAY: new TestRemote(),
    UNREGISTERED_GATEWAY: new TestRemote(),
    FAILING_HEALTH_GATEWAY: new TestRemote(),
    STOPPING_GATEWAY: new TestRemote(),
    REPORTING_GATEWAY: new TestRemote(),
    FORGETFUL_GATEWAY: new TestRemote({ unknownWorkerId: VALUES.UNKNOWN_WORKER_ID }),
    FAILING_GATEWAY: new TestRemote({ failReport: true }),
    GONE_GATEWAY: new TestRemote({ failRemoveWorker: true }),
    NOT_ADDING_GATEWAY: new TestRemote({ failAddWorker: true }),
    NOT_DISCONNECTING_GATEWAY: new TestRemote({ failDisconnect: true }),

    // For remote workers
    WORKER: new TestRemote(),
    STARTING_WORKER: new TestRemote(),
    STOPPING_WORKER: new TestRemote(),
    DEGRADED_WORKER: new TestRemote(),
    NOT_CONNECTING_WORKER: new TestRemote({ failConnect: true }),
    NOT_DISCONNECTING_WORKER: new TestRemote({ failDisconnect: true }),
    NEVER_CONNECTED_WORKER: new TestRemote({ failDisconnect: true }),
    UNHEALTHY_WORKER: new TestRemote({ healthy: false })
};
