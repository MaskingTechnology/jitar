
import ImportManager from '../../../src/modules/ImportManager';

import { MODULE_RESOLVERS } from './moduleResolvers.fixture';

export const IMPORT_MANAGERS =
{
    TEST: new ImportManager(MODULE_RESOLVERS.TEST)
};
