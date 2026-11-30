
import BuildManager from '../../src/BuildManager';

import { CONFIGURATIONS } from './configurations.fixture';

// Fails while reading, so it never writes to the (real) target location
const invalidSegmentsManager = new BuildManager(CONFIGURATIONS.INVALID_SEGMENTS);

export const BUILD_MANAGERS =
{
    INVALID_SEGMENTS: invalidSegmentsManager
};
