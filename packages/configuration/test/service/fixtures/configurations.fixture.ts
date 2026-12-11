
import type { GatewayConfiguration, HttpConfiguration, ProxyConfiguration, RemoteWorkerConfiguration, RepositoryConfiguration, ServiceConfiguration, StandaloneConfiguration, WorkerConfiguration } from '../../../src/service';

import { PATHS } from '../../fixtures/paths.fixture';

import { FILENAMES } from './filenames.fixture';

const root = PATHS.ROOT;
const url = 'https://server';
const fallback = 'index.html';
const assetRoot = './assets';
const assets = ['index.html', 'favicon.ico'];
const segments = ['segment'];
const directoryIndex = 'index.html';
const trustKey = 'trust-key';
const gateway = 'https://gateway';
const repository = 'https://repository';

const httpConfiguration: HttpConfiguration = { bodyLimit: 1024, proxied: true, fileCacheControl: 'max-age=3600', rpcCacheControl: 'no-store' };
const gatewayConfiguration: GatewayConfiguration = { monitorInterval: 5000, trustKey };
const proxyConfiguration: ProxyConfiguration = { gateway, repository };
const repositoryConfiguration: RepositoryConfiguration = { directoryIndex, fallback, assetRoot, assets };
const standaloneConfiguration: StandaloneConfiguration = { segments, directoryIndex, fallback, assetRoot, assets };
const workerConfiguration: WorkerConfiguration = { gateway, segments, trustKey, reportInterval: 3000 };
const remoteWorkerConfiguration: RemoteWorkerConfiguration = { unavailableThreshold: 6000, stoppedThreshold: 18000 };

// Contains every supported field
const fullInput =
{
    url,
    setUp: ['setUp'],
    tearDown: ['tearDown'],
    middleware: ['middleware'],
    healthChecks: ['healthChecks'],

    http: httpConfiguration,

    gateway: gatewayConfiguration,
    proxy: proxyConfiguration,
    repository: repositoryConfiguration,
    standalone: standaloneConfiguration,
    worker: workerConfiguration,
    remoteWorker: remoteWorkerConfiguration
};

const fullOutput: ServiceConfiguration =
{
    ...fullInput,
    meta: { root, configFile: FILENAMES.FULL }
};

// Contains only the required fields
const minimalInput = { url };

const minimalOutput: ServiceConfiguration =
{
    ...minimalInput,
    meta: { root, configFile: FILENAMES.MINIMAL }
};

// Has an unknown field, misses the URL, has an invalid URL, misses required fields of service groups
// (the standalone segments come from the worker scheme), and has intervals outside their limits
const invalidInput =
{
    unknown: true,
    gateway: { monitorInterval: 0 },
    proxy: { gateway: 'not-a-url' },
    standalone: {},
    worker: { reportInterval: 2147483648 }
};

export const CONFIGURATIONS =
{
    INPUT:
    {
        FULL: fullInput,
        MINIMAL: minimalInput,
        INVALID: invalidInput
    },
    OUTPUT:
    {
        FULL: fullOutput,
        MINIMAL: minimalOutput
    }
};
