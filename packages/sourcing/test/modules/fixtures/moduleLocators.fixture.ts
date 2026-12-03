
import LocalModuleLocator from '../../../src/modules/LocalModuleLocator';
import RemoteModuleLocator from '../../../src/modules/RemoteModuleLocator';

import { FILE_MANAGERS } from '../../files/fixtures';
import { LOCATIONS } from '../../fixtures/locations.fixture';

import TestModuleLocator from './TestModuleLocator';

export const MODULE_LOCATORS =
{
    LOCAL: new LocalModuleLocator(FILE_MANAGERS.POSIX),
    REMOTE: new RemoteModuleLocator(LOCATIONS.REMOTE),
    TEST: new TestModuleLocator(LOCATIONS.APPLICATION_URL)
};
