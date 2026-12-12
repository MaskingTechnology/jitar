
import { ExecutionManager } from '@jitar/execution';

import { SEGMENTS } from './segments.fixture';
import { SOURCING_MANAGERS } from './sourcingManagers.fixture';

const generalExecutionManager = new ExecutionManager(SOURCING_MANAGERS.MEMORY);
generalExecutionManager.addSegment(SEGMENTS.GENERAL);

export const EXECUTION_MANAGERS =
{
    GENERAL: generalExecutionManager
};
