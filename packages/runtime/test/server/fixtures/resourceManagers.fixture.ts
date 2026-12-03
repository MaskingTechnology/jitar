
import ResourceManager from '../../../src/server/ResourceManager';

import { sourcingManager } from '../../fixtures';

export const RESOURCE_MANAGERS =
{
    GENERAL: new ResourceManager(sourcingManager, ['setUp.js'], ['tearDown.js']),
    EMPTY: new ResourceManager(sourcingManager),
    FAILING: new ResourceManager(sourcingManager, ['unknown.js'], ['unknown.js'])
};
