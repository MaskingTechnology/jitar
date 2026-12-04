
import ResourceManager from '../../../src/server/ResourceManager';

import { SOURCING_MANAGERS } from '../../fixtures';

export const RESOURCE_MANAGERS =
{
    GENERAL: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['setUp.js'], ['tearDown.js']),
    EMPTY: new ResourceManager(SOURCING_MANAGERS.MEMORY),
    FAILING: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['unknown.js'], ['unknown.js']),
    TEAR_DOWN_FAILING: new ResourceManager(SOURCING_MANAGERS.MEMORY, ['setUp.js'], ['unknown.js']),
    START_ROLLBACK: new ResourceManager(SOURCING_MANAGERS.START_ROLLBACK, ['setUp.js'], ['tearDown.js']),
    SET_UP_FAILING: new ResourceManager(SOURCING_MANAGERS.SET_UP_FAILING, ['unknown.js'], ['tearDown.js']),
    DOUBLE_START: new ResourceManager(SOURCING_MANAGERS.DOUBLE_START, ['setUp.js'], ['tearDown.js']),
    DOUBLE_STOP: new ResourceManager(SOURCING_MANAGERS.DOUBLE_STOP, ['setUp.js'], ['tearDown.js'])
};
