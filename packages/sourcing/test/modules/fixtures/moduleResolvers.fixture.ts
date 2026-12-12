
import LocalModuleResolver from '../../../src/modules/LocalModuleResolver';
import RemoteModuleResolver from '../../../src/modules/RemoteModuleResolver';

import { FILE_MANAGERS } from '../../files/fixtures';
import { ROOTS } from '../../fixtures/roots.fixture';

import TestModuleResolver from './TestModuleResolver';

export const MODULE_RESOLVERS =
{
    LOCAL: new LocalModuleResolver(FILE_MANAGERS.POSIX),
    REMOTE: new RemoteModuleResolver(ROOTS.REMOTE_URL),
    TEST: new TestModuleResolver(ROOTS.APPLICATION_URL)
};
