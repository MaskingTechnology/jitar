
import RemoteRepository from '../../../src/repository/RemoteRepository';

import { VALUES } from '../../fixtures';

import { REMOTES } from './remotes.fixture';

const url = VALUES.URL;

const generalRepository = new RemoteRepository({ url, remote: REMOTES.GENERAL });
const startingRepository = new RemoteRepository({ url, remote: REMOTES.STARTING });

const stoppingRepository = new RemoteRepository({ url, remote: REMOTES.STOPPING });
await stoppingRepository.start();

const failingStartRepository = new RemoteRepository({ url, remote: REMOTES.NOT_CONNECTING });

const failingStopRepository = new RemoteRepository({ url, remote: REMOTES.NOT_DISCONNECTING });
await failingStopRepository.start();

const unhealthyRepository = new RemoteRepository({ url, remote: REMOTES.UNHEALTHY });

export const REMOTE_REPOSITORIES =
{
    GENERAL: generalRepository,
    STARTING: startingRepository,
    STOPPING: stoppingRepository,
    FAILING_START: failingStartRepository,
    FAILING_STOP: failingStopRepository,
    UNHEALTHY: unhealthyRepository
};
