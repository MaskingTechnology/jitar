
import type { ServiceConfiguration } from '@jitar/configuration';

import ServerBuilder from '../../../src/server/ServerBuilder';

import { REMOTE_BUILDERS, SOURCING_MANAGERS, VALUES } from '../../fixtures';

const meta = { root: './', configFile: 'service.json' };

export const SERVER_BUILDERS =
{
    GENERAL: new ServerBuilder(SOURCING_MANAGERS.MEMORY, REMOTE_BUILDERS.GENERAL)
};

export const SERVICE_CONFIGURATIONS: Record<string, ServiceConfiguration> =
{
    GATEWAY: { meta, gateway: { trustKey: VALUES.TRUST_KEY } },
    WORKER: { meta, worker: { segments: ['general'], trustKey: VALUES.TRUST_KEY } },
    REPOSITORY: { meta, repository: { } },
    PROXY: { meta, proxy: { gateway: VALUES.REMOTE_URL, repository: VALUES.REMOTE_URL } },
    STANDALONE: { meta, standalone: { segments: ['general'] } },
    UNKNOWN: { meta },
    MULTIPLE: { meta, worker: { segments: ['general'] }, repository: { } },
    WORKER_WITH_GATEWAY: { meta, worker: { segments: ['general'], gateway: VALUES.REMOTE_URL } },
    REPOSITORY_WITH_ASSET_ROOT: { meta, repository: { assetRoot: VALUES.ASSET_ROOT } },
    REPOSITORY_WITH_ASSETS: { meta, repository: { assets: ['*.html'] } },

    // Added workers become stopped right away, instead of after the default thresholds
    GATEWAY_WITH_THRESHOLDS: { meta, gateway: { }, remoteWorker: { unavailableThreshold: 0, stoppedThreshold: 0 } },

    // The extensions are missing on purpose, except for the tear down
    RESOURCES: { meta, setUp: ['setUp'], tearDown: ['tearDown.js'], middleware: ['middleware'], healthChecks: ['health'], gateway: { } }
};
