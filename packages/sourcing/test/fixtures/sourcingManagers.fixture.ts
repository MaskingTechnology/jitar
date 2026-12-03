
import { LocalSourcingManager, RemoteSourcingManager } from '../../src';

import { FILE_MANAGERS } from '../files/fixtures';
import { IMPORT_MANAGERS } from '../modules/fixtures';

import { LOCATIONS } from './locations.fixture';
import TestSourcingManager from './TestSourcingManager';

export const fileManager = FILE_MANAGERS.POSIX;
export const importManager = IMPORT_MANAGERS.TEST;

export const SOURCING_MANAGERS =
{
    TEST: new TestSourcingManager(fileManager, importManager),
    LOCAL: new LocalSourcingManager(LOCATIONS.APPLICATION),
    REMOTE: new RemoteSourcingManager(LOCATIONS.REMOTE)
};
