
import MiddlewareManager from '../../src/MiddlewareManager';

import { FILENAMES } from './filenames.fixture';
import { MIDDLEWARES } from './middlewares.fixture';
import { moduleImporter } from './moduleImporter.fixture';

// Most managers are used by a single test, because starting, stopping, loading,
// adding and clearing change their state.

const generalManager = new MiddlewareManager(moduleImporter);
generalManager.addMiddleware(MIDDLEWARES.FIRST);
generalManager.addMiddleware(MIDDLEWARES.SECOND);
generalManager.addMiddleware(MIDDLEWARES.THIRD);

const emptyManager = new MiddlewareManager(moduleImporter);

const failingManager = new MiddlewareManager(moduleImporter);
failingManager.addMiddleware(MIDDLEWARES.FIRST);
failingManager.addMiddleware(MIDDLEWARES.FAILING);

const startableManager = new MiddlewareManager(moduleImporter, [FILENAMES.FIRST, FILENAMES.THIRD]);
const startedTwiceManager = new MiddlewareManager(moduleImporter, [FILENAMES.FIRST]);
const startedConcurrentlyManager = new MiddlewareManager(moduleImporter, [FILENAMES.FIRST]);
const invalidFileStartedConcurrentlyManager = new MiddlewareManager(moduleImporter, [FILENAMES.INVALID]);
const nonExistingFileManager = new MiddlewareManager(moduleImporter, [FILENAMES.NON_EXISTING]);
const invalidFileManager = new MiddlewareManager(moduleImporter, [FILENAMES.INVALID]);

const partiallyInvalidFileManager = new MiddlewareManager(moduleImporter, [FILENAMES.FIRST, FILENAMES.INVALID]);
partiallyInvalidFileManager.addMiddleware(MIDDLEWARES.SECOND);

const stoppableManager = new MiddlewareManager(moduleImporter, [FILENAMES.FIRST]);
stoppableManager.addMiddleware(MIDDLEWARES.THIRD);

const unstartedManager = new MiddlewareManager(moduleImporter);
unstartedManager.addMiddleware(MIDDLEWARES.FIRST);

const loadableManager = new MiddlewareManager(moduleImporter);
const addableManager = new MiddlewareManager(moduleImporter);

const clearableManager = new MiddlewareManager(moduleImporter);
clearableManager.addMiddleware(MIDDLEWARES.FIRST);
clearableManager.addMiddleware(MIDDLEWARES.THIRD);

export const MIDDLEWARE_MANAGERS =
{
    GENERAL: generalManager,
    EMPTY: emptyManager,
    FAILING: failingManager,
    STARTABLE: startableManager,
    STARTED_TWICE: startedTwiceManager,
    STARTED_CONCURRENTLY: startedConcurrentlyManager,
    INVALID_FILE_STARTED_CONCURRENTLY: invalidFileStartedConcurrentlyManager,
    NON_EXISTING_FILE: nonExistingFileManager,
    INVALID_FILE: invalidFileManager,
    PARTIALLY_INVALID_FILE: partiallyInvalidFileManager,
    STOPPABLE: stoppableManager,
    UNSTARTED: unstartedManager,
    LOADABLE: loadableManager,
    ADDABLE: addableManager,
    CLEARABLE: clearableManager
};
