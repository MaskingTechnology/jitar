
import RemoteGateway from '../../../src/gateway/RemoteGateway';

import { VALUES } from '../../fixtures';

import { REMOTES } from './remotes.fixture';

const url = VALUES.GATEWAY_URL;

const generalGateway = new RemoteGateway({ url, remote: REMOTES.GATEWAY });

const startingGateway = new RemoteGateway({ url, remote: REMOTES.STARTING_GATEWAY });

const stoppingGateway = new RemoteGateway({ url, remote: REMOTES.STOPPING_GATEWAY });
await stoppingGateway.start();

const unhealthyGateway = new RemoteGateway({ url, remote: REMOTES.UNHEALTHY });

export const REMOTE_GATEWAYS =
{
    GENERAL: generalGateway,
    STARTING: startingGateway,
    STOPPING: stoppingGateway,
    UNHEALTHY: unhealthyGateway
};
