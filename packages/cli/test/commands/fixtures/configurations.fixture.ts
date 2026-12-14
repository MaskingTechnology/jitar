
import type { RuntimeConfiguration, ServiceConfiguration } from '@jitar/configuration';
import type { HttpConfiguration } from '@jitar/http';

const meta = { root: './', configFile: 'service.json' };

const runtimeConfiguration: RuntimeConfiguration =
{
    source: './src',
    target: './dist',
    segments: './segments',
    resources: './resources',
    build: { ignore: [] },
    meta: { root: './', configFile: 'jitar.json' }
};

const httpServiceConfiguration: ServiceConfiguration =
{
    http: { host: '127.0.0.1', port: 4000, bodyLimit: 1024, proxied: false, fileCacheControl: 'no-cache', rpcCacheControl: 'no-store' },
    gateway: {},
    meta
};

const defaultServiceConfiguration: ServiceConfiguration =
{
    gateway: {},
    meta
};

// What the start command passes to the http server: the service options without the host
const httpServerConfiguration: HttpConfiguration = { port: 4000, bodyLimit: 1024, proxied: false, fileCacheControl: 'no-cache', rpcCacheControl: 'no-store' };
const defaultServerConfiguration: HttpConfiguration = { port: 3000 };

export const CONFIGURATIONS =
{
    RUNTIME: runtimeConfiguration,
    HTTP_SERVICE: httpServiceConfiguration,
    DEFAULT_SERVICE: defaultServiceConfiguration,
    HTTP_SERVER: httpServerConfiguration,
    DEFAULT_SERVER: defaultServerConfiguration
};
