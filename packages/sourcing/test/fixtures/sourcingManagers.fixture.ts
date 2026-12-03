
import { LocalSourcingManager, RemoteSourcingManager } from '../../src';

import { FILE_MANAGERS } from '../files/fixtures';
import { IMPORT_MANAGERS } from '../modules/fixtures';

import { ROOTS } from './roots.fixture';
import TestSourcingManager from './TestSourcingManager';

export const fileManager = FILE_MANAGERS.POSIX;
export const importManager = IMPORT_MANAGERS.TEST;

export const SOURCING_MANAGERS =
{
    TEST: new TestSourcingManager(fileManager, importManager),
    LOCAL: new LocalSourcingManager(ROOTS.APPLICATION_PATH),
    REMOTE: new RemoteSourcingManager(ROOTS.REMOTE_URL)
};
