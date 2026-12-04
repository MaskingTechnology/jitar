
import RemoteGateway from '../../../src/gateway/RemoteGateway';

import { VALUES } from '../../fixtures';

import { REMOTES } from './remotes.fixture';

const url = VALUES.GATEWAY_URL;

const generalGateway = new RemoteGateway({ url, remote: REMOTES.GATEWAY });

const startingGateway = new RemoteGateway({ url, remote: REMOTES.STARTING_GATEWAY });

const stoppingGateway = new RemoteGateway({ url, remote: REMOTES.STOPPING_GATEWAY });
await stoppingGateway.start();

const failingStartGateway = new RemoteGateway({ url, remote: REMOTES.NOT_CONNECTING_GATEWAY });

const failingStopGateway = new RemoteGateway({ url, remote: REMOTES.NOT_DISCONNECTING_GATEWAY });
await failingStopGateway.start();

const unhealthyGateway = new RemoteGateway({ url, remote: REMOTES.UNHEALTHY });

export const REMOTE_GATEWAYS =
{
    GENERAL: generalGateway,
    STARTING: startingGateway,
    STOPPING: stoppingGateway,
    FAILING_START: failingStartGateway,
    FAILING_STOP: failingStopGateway,
    UNHEALTHY: unhealthyGateway
};
