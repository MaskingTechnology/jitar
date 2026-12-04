
import ExecutionClassResolver from '../../src/ExecutionClassResolver';

import { EXECUTION_MANAGERS } from './executionManagers.fixture';

export const CLASS_RESOLVERS =
{
    GENERAL: new ExecutionClassResolver(EXECUTION_MANAGERS.GENERAL)
};
