
import { FILES, TestRemote } from '../../fixtures';

export const REMOTES =
{
    GENERAL: new TestRemote({ files: [FILES.TEXT] }),
    STARTING: new TestRemote(),
    STOPPING: new TestRemote(),
    UNHEALTHY: new TestRemote({ healthy: false }),
    NOT_CONNECTING: new TestRemote({ failConnect: true }),
    NOT_DISCONNECTING: new TestRemote({ failDisconnect: true })
};
