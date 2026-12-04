
import LocalRepository from '../../../src/repository/LocalRepository';

import { TestHealthManager, VALUES } from '../../fixtures';

import { FILENAMES } from './filenames.fixture';
import { sourcingManager } from './sourcingManagers.fixture';

const url = VALUES.URL;
const assets = new Set([FILENAMES.HTML, FILENAMES.PNG, FILENAMES.DIR_INDEX, FILENAMES.HOME]);
const fallback = FILENAMES.HTML;

function createRepository(healthy = true, repositoryFallback?: string): LocalRepository
{
    const healthManager = new TestHealthManager({ healthy });

    // Without a directory index, so it uses the default (index.html)
    return new LocalRepository({ url, assets, healthManager, sourcingManager, fallback: repositoryFallback });
}

const fileRepository = createRepository();
const webRepository = createRepository(true, fallback);
const missingFallbackRepository = createRepository(true, FILENAMES.MISSING_FALLBACK);

const customIndexRepository = new LocalRepository({ url, assets, healthManager: new TestHealthManager(), sourcingManager, directoryIndex: FILENAMES.HOME });

const startingRepository = createRepository();
const unhealthyRepository = createRepository(false);

const failingStartRepository = new LocalRepository({ url, assets, healthManager: new TestHealthManager({ failCheck: true }), sourcingManager });

const failingStopRepository = new LocalRepository({ url, assets, healthManager: new TestHealthManager({ failStop: true }), sourcingManager });
await failingStopRepository.start();

const stoppingRepository = createRepository();
await stoppingRepository.start();

export const LOCAL_REPOSITORIES =
{
    FILE: fileRepository,
    WEB: webRepository,
    MISSING_FALLBACK: missingFallbackRepository,
    CUSTOM_INDEX: customIndexRepository,
    STARTING: startingRepository,
    UNHEALTHY: unhealthyRepository,
    STOPPING: stoppingRepository,
    FAILING_START: failingStartRepository,
    FAILING_STOP: failingStopRepository
};
