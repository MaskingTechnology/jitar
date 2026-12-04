
import ResourceManager from '../../../src/server/ResourceManager';

import { SOURCING_MANAGERS } from '../../fixtures';

export const RESOURCE_MANAGERS =
{
    GENERAL: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['setUp.js'], ['tearDown.js']),
    EMPTY: new ResourceManager(SOURCING_MANAGERS.MEMORY),
    FAILING: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['unknown.js'], ['unknown.js']),
    START_ROLLBACK: new ResourceManager(SOURCING_MANAGERS.START_ROLLBACK, ['setUp.js'], ['tearDown.js']),
    SET_UP_FAILING: new ResourceManager(SOURCING_MANAGERS.SET_UP_FAILING, ['unknown.js'], ['tearDown.js'])
};
