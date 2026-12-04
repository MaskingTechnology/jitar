
import { TestRemote } from '../../fixtures';

export const REMOTES =
{
    WORKER: new TestRemote(),
    EXPIRED_WORKER: new TestRemote(),
    GATEWAY: new TestRemote(),
    STARTING_GATEWAY: new TestRemote(),
    STOPPING_GATEWAY: new TestRemote(),
    UNHEALTHY: new TestRemote({ healthy: false })
};
