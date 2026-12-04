
import LocalProxy from '../../../src/proxy/LocalProxy';

import { VALUES } from '../../fixtures';

import { PROVIDERS, RUNNERS } from './services.fixture';

const url = VALUES.URL;

const generalProxy = new LocalProxy({ url, provider: PROVIDERS.GENERAL, runner: RUNNERS.GENERAL });

const startingProxy = new LocalProxy({ url, provider: PROVIDERS.STARTING, runner: RUNNERS.STARTING });

const stoppingProxy = new LocalProxy({ url, provider: PROVIDERS.STOPPING, runner: RUNNERS.STOPPING });
await stoppingProxy.start();

const failingStartProxy = new LocalProxy({ url, provider: PROVIDERS.ROLLING_BACK, runner: RUNNERS.FAILING_START });

const unhealthyProviderProxy = new LocalProxy({ url, provider: PROVIDERS.UNHEALTHY, runner: RUNNERS.GENERAL });
const unhealthyRunnerProxy = new LocalProxy({ url, provider: PROVIDERS.GENERAL, runner: RUNNERS.UNHEALTHY });

export const LOCAL_PROXIES =
{
    GENERAL: generalProxy,
    STARTING: startingProxy,
    STOPPING: stoppingProxy,
    FAILING_START: failingStartProxy,
    UNHEALTHY_PROVIDER: unhealthyProviderProxy,
    UNHEALTHY_RUNNER: unhealthyRunnerProxy
};
