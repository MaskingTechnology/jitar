
import ExecutionManager from '../../src/ExecutionManager';

import { SEGMENTS } from '../models/fixtures';

import { FILENAMES } from './filenames.fixture';
import { moduleImporter } from './moduleImporter.fixture';

const generalManager = new ExecutionManager(moduleImporter);
generalManager.addSegment(SEGMENTS.GENERAL);

// Every state changing test gets its own instance, so the tests don't influence each other
const startableManager = new ExecutionManager(moduleImporter, [FILENAMES.GENERAL, FILENAMES.EMPTY]);
const unstartableManager = new ExecutionManager(moduleImporter, [FILENAMES.GENERAL, FILENAMES.NON_EXISTING]);
const invalidSegmentManager = new ExecutionManager(moduleImporter, [FILENAMES.GENERAL, FILENAMES.INVALID]);

// Has a segment added before starting, and fails to start because of the invalid segment file
const rollbackManager = new ExecutionManager(moduleImporter, [FILENAMES.GENERAL, FILENAMES.INVALID]);
rollbackManager.addSegment(SEGMENTS.HIDDEN);
const loadableManager = new ExecutionManager(moduleImporter);

const stoppableManager = new ExecutionManager(moduleImporter);
stoppableManager.addSegment(SEGMENTS.GENERAL);

export const EXECUTION_MANAGERS =
{
    GENERAL: generalManager,
    STARTABLE: startableManager,
    UNSTARTABLE: unstartableManager,
    INVALID_SEGMENT: invalidSegmentManager,
    ROLLBACK: rollbackManager,
    LOADABLE: loadableManager,
    STOPPABLE: stoppableManager
};
