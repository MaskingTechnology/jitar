
import type { RuntimeConfiguration, ServiceConfiguration } from '../../src';

import { FILENAMES } from './filenames.fixture';
import { PATHS } from './paths.fixture';

const root = PATHS.ROOT;

const runtimeInput = { source: './source' };

const runtimeOutput: RuntimeConfiguration =
{
    source: './source',
    target: './dist',
    segments: './segments',
    resources: './resources',
    build: { ignore: [] },
    meta: { root, configFile: FILENAMES.RUNTIME }
};

const serviceInput = { http: { host: 'localhost', port: 3000 }, worker: { segments: ['default'] } };

const serviceOutput: ServiceConfiguration =
{
    ...serviceInput,
    meta: { root, configFile: FILENAMES.SERVICE }
};

export const CONFIGURATIONS =
{
    INPUT:
    {
        RUNTIME: runtimeInput,
        SERVICE: serviceInput
    },
    OUTPUT:
    {
        RUNTIME: runtimeOutput,
        SERVICE: serviceOutput
    }
};
