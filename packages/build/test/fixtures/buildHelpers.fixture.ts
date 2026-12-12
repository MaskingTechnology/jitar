
import BuildHelper from '../../src/BuildHelper';

import { CONFIGURATIONS } from './configurations.fixture';

// Gets read by the spec before the tests run
const generalHelper = new BuildHelper(CONFIGURATIONS.GENERAL);

// Never gets read
const unreadHelper = new BuildHelper(CONFIGURATIONS.GENERAL);

const invalidSegmentsHelper = new BuildHelper(CONFIGURATIONS.INVALID_SEGMENTS);

export const BUILD_HELPERS =
{
    GENERAL: generalHelper,
    UNREAD: unreadHelper,
    INVALID_SEGMENTS: invalidSegmentsHelper
};
