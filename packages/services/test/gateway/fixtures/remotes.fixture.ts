
import { TestRemote } from '../../fixtures';

export const REMOTES =
{
    WORKER: new TestRemote(),
    EXPIRED_WORKER: new TestRemote(),
    GATEWAY: new TestRemote(),
    STARTING_GATEWAY: new TestRemote(),
    STOPPING_GATEWAY: new TestRemote(),
    NOT_CONNECTING_GATEWAY: new TestRemote({ failConnect: true }),
    NOT_DISCONNECTING_GATEWAY: new TestRemote({ failDisconnect: true }),
    UNHEALTHY: new TestRemote({ healthy: false })
};
