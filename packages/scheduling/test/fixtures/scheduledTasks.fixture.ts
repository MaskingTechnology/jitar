
import ScheduledTask from '../../src/ScheduledTask';

import { logger } from './logger.fixture';
import { TASKS } from './tasks.fixture';
import { VALUES } from './values.fixture';

// A task keeps its state between tests, and a stop can only finish when its execution does,
// so every test builds its own task
export const SCHEDULED_TASKS =
{
    DEFAULT: () => new ScheduledTask(logger, 'default', TASKS.DEFAULT.execute),
    CUSTOM: () => new ScheduledTask(logger, 'custom', TASKS.CUSTOM.execute, VALUES.CUSTOM_INTERVAL),
    FAILING: () => new ScheduledTask(logger, 'failing', TASKS.FAILING.execute, VALUES.CUSTOM_INTERVAL),
    SLOW: () => new ScheduledTask(logger, VALUES.SLOW_NAME, TASKS.SLOW.execute, VALUES.CUSTOM_INTERVAL),
    LONG: () => new ScheduledTask(logger, 'long', TASKS.LONG.execute, VALUES.CUSTOM_INTERVAL)
};
