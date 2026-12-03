
import ResourceManager from '../../../src/server/ResourceManager';

import { SOURCING_MANAGERS } from '../../fixtures';

export const RESOURCE_MANAGERS =
{
    GENERAL: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['setUp.js'], ['tearDown.js']),
    EMPTY: new ResourceManager(SOURCING_MANAGERS.MEMORY),
    FAILING: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['unknown.js'], ['unknown.js'])
};
