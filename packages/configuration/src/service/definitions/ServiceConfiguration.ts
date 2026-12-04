
import type { ValidationScheme } from '@jitar/validation';

import GatewayConfiguration, { validationScheme as gatewayValidationScheme } from './GatewayConfiguration';
import HttpConfiguration, { validationScheme as httpValidationScheme } from './HttpConfiguration';
import ProxyConfiguration, { validationScheme as proxyValidationScheme } from './ProxyConfiguration';
import RepositoryConfiguration, { validationScheme as repositoryValidationScheme } from './RepositoryConfiguration';
import StandaloneConfiguration, { validationScheme as standaloneValidationScheme } from './StandaloneConfiguration';
import WorkerConfiguration, { validationScheme as workerValidationScheme } from './WorkerConfiguration';
import RemoteWorkerConfiguration, { validationScheme as remoteWorkerValidationScheme } from './RemoteWorkerConfiguration';

type ServiceConfiguration =
{
    readonly url: string;
    readonly setUp?: string[];
    readonly tearDown?: string[];
    readonly middleware?: string[];
    readonly healthChecks?: string[];

    readonly http?: HttpConfiguration;

    readonly gateway?: GatewayConfiguration;
    readonly proxy?: ProxyConfiguration;
    readonly repository?: RepositoryConfiguration;
    readonly standalone?: StandaloneConfiguration;
    readonly worker?: WorkerConfiguration;
    readonly remoteWorker?: RemoteWorkerConfiguration;

    readonly meta:
    {
        readonly root: string;
        readonly configFile: string;
    }
};

export default ServiceConfiguration;

const validationScheme: ValidationScheme =
{
    url: { type: 'url', required: true },
    setUp: { type: 'list', required: false, items: { type: 'string' } },
    tearDown: { type: 'list', required: false, items: { type: 'string' } },
    middleware: { type: 'list', required: false, items: { type: 'string' } },
    healthChecks: { type: 'list', required: false, items: { type: 'string' } },

    http: { type: 'group', required: false, fields: httpValidationScheme },

    gateway: { type: 'group', required: false, fields: gatewayValidationScheme },
    proxy: { type: 'group', required: false, fields: proxyValidationScheme },
    repository: { type: 'group', required: false, fields: repositoryValidationScheme },
    standalone: { type: 'group', required: false, fields: standaloneValidationScheme },
    worker: { type: 'group', required: false, fields: workerValidationScheme },
    remoteWorker: { type: 'group', required: false, fields: remoteWorkerValidationScheme }
};

export { validationScheme };
