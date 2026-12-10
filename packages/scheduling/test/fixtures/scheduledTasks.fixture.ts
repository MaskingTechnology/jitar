
import ScheduledTask from '../../src/ScheduledTask';

import { logger } from './logger.fixture';
import { TASKS } from './tasks.fixture';
import { VALUES } from './values.fixture';

// A task keeps its state between tests, and a stop can only finish when its execution does,
// so every test builds its own task
export const SCHEDULED_TASKS =
{
    CUSTOM: () => new ScheduledTask('custom', TASKS.CUSTOM.execute, VALUES.CUSTOM_INTERVAL, logger),
    FAILING: () => new ScheduledTask('failing', TASKS.FAILING.execute, VALUES.CUSTOM_INTERVAL, logger),
    SLOW: () => new ScheduledTask(VALUES.SLOW_NAME, TASKS.SLOW.execute, VALUES.CUSTOM_INTERVAL, logger),
    LONG: () => new ScheduledTask('long', TASKS.LONG.execute, VALUES.CUSTOM_INTERVAL, logger)
};
