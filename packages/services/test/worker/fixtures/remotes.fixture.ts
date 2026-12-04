
import { TestRemote } from '../../fixtures';

import { DATES } from './dates.fixture';

export const REMOTES =
{
    // For local workers (the remote of their gateway)
    GATEWAY: new TestRemote({ result: DATES.SERIALIZED }),
    PUBLIC_GATEWAY: new TestRemote(),
    REGISTERING_GATEWAY: new TestRemote(),
    NOT_REGISTERING_GATEWAY: new TestRemote(),
    STOPPING_GATEWAY: new TestRemote(),
    REPORTING_GATEWAY: new TestRemote(),

    // For remote workers
    WORKER: new TestRemote(),
    STARTING_WORKER: new TestRemote(),
    STOPPING_WORKER: new TestRemote(),
    UNHEALTHY_WORKER: new TestRemote({ healthy: false })
};
