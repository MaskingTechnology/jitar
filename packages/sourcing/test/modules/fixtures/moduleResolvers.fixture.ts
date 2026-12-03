
import LocalModuleResolver from '../../../src/modules/LocalModuleResolver';
import RemoteModuleResolver from '../../../src/modules/RemoteModuleResolver';

import { FILE_MANAGERS } from '../../files/fixtures';
import { LOCATIONS } from '../../fixtures/locations.fixture';

import TestModuleResolver from './TestModuleResolver';

export const MODULE_RESOLVERS =
{
    LOCAL: new LocalModuleResolver(FILE_MANAGERS.POSIX),
    REMOTE: new RemoteModuleResolver(LOCATIONS.REMOTE),
    TEST: new TestModuleResolver(LOCATIONS.APPLICATION_URL)
};
