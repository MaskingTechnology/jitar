
import type { RuntimeConfiguration } from '@jitar/configuration';

import { PATHS } from './paths.fixture';

const generalConfiguration: RuntimeConfiguration =
{
    source: PATHS.SOURCE,
    target: PATHS.TARGET,
    segments: PATHS.SEGMENTS,
    resources: PATHS.RESOURCES,
    build: { ignore: ['**/*.mock.js'] },
    meta: { root: PATHS.ROOT, configFile: './jitar.json' }
};

// Refers to a segment file with a module that does not exist
const invalidSegmentsConfiguration: RuntimeConfiguration =
{
    ...generalConfiguration,
    segments: PATHS.INVALID_SEGMENTS
};

export const CONFIGURATIONS =
{
    GENERAL: generalConfiguration,
    INVALID_SEGMENTS: invalidSegmentsConfiguration
};
