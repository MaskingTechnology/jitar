
import ImportManager from '../../../src/modules/ImportManager';

import { MODULE_LOCATORS } from './moduleLocators.fixture';

export const IMPORT_MANAGERS =
{
    TEST: new ImportManager(MODULE_LOCATORS.TEST)
};
