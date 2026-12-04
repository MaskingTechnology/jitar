
import RemoteRepository from '../../../src/repository/RemoteRepository';

import { TestRemote, VALUES } from '../../fixtures';

import { FILES } from './files.fixture';

const url = VALUES.URL;

const generalRemote = new TestRemote({ files: [FILES.REMOTE] });
const startingRemote = new TestRemote();
const stoppingRemote = new TestRemote();
const unhealthyRemote = new TestRemote({ healthy: false });

const generalRepository = new RemoteRepository({ url, remote: generalRemote });
const startingRepository = new RemoteRepository({ url, remote: startingRemote });

const stoppingRepository = new RemoteRepository({ url, remote: stoppingRemote });
await stoppingRepository.start();

const unhealthyRepository = new RemoteRepository({ url, remote: unhealthyRemote });

export const REMOTES =
{
    GENERAL: generalRemote,
    STARTING: startingRemote,
    STOPPING: stoppingRemote
};

export const REMOTE_REPOSITORIES =
{
    GENERAL: generalRepository,
    STARTING: startingRepository,
    STOPPING: stoppingRepository,
    UNHEALTHY: unhealthyRepository
};
