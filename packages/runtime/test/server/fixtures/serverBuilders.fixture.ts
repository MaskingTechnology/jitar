
import type { ServiceConfiguration } from '@jitar/configuration';

import ServerBuilder from '../../../src/server/ServerBuilder';

import { VALUES, remoteBuilder, sourcingManager } from '../../fixtures';

const url = VALUES.URL;
const meta = { root: './', configFile: 'service.json' };

export const SERVER_BUILDERS =
{
    GENERAL: new ServerBuilder(sourcingManager, remoteBuilder)
};

export const SERVICE_CONFIGURATIONS: Record<string, ServiceConfiguration> =
{
    GATEWAY: { url, meta, gateway: { trustKey: VALUES.TRUST_KEY } },
    WORKER: { url, meta, worker: { segments: ['general'], trustKey: VALUES.TRUST_KEY } },
    REPOSITORY: { url, meta, repository: { } },
    PROXY: { url, meta, proxy: { gateway: VALUES.REMOTE_URL, repository: VALUES.REMOTE_URL } },
    STANDALONE: { url, meta, standalone: { segments: ['general'] } },
    UNKNOWN: { url, meta },

    // The extensions are missing on purpose, except for the tear down
    RESOURCES: { url, meta, setUp: ['setUp'], tearDown: ['tearDown.js'], middleware: ['middleware'], healthChecks: ['health'], gateway: { } }
};
