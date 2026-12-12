
import RemoteWorkerBuilder from '../../../src/worker/RemoteWorkerBuilder';

import { TestRemoteBuilder } from '../../fixtures';

const generalRemoteBuilder = new TestRemoteBuilder();
const expiringRemoteBuilder = new TestRemoteBuilder();

export const REMOTE_BUILDERS =
{
    GENERAL: generalRemoteBuilder,
    EXPIRING: expiringRemoteBuilder
};

export const REMOTE_WORKER_BUILDERS =
{
    GENERAL: new RemoteWorkerBuilder(generalRemoteBuilder),
    // The thresholds of zero make the built workers stopped when updated
    EXPIRING: new RemoteWorkerBuilder(expiringRemoteBuilder, 0, 0)
};
