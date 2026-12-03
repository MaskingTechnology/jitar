
import { ExecutionManager } from '@jitar/execution';

import { SEGMENTS } from './segments.fixture';
import { sourcingManager } from './sourcingManagers.fixture';

const generalExecutionManager = new ExecutionManager(sourcingManager);
generalExecutionManager.addSegment(SEGMENTS.GENERAL);

export const EXECUTION_MANAGERS =
{
    GENERAL: generalExecutionManager
};
