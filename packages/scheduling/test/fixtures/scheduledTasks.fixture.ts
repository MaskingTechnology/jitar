
import ScheduledTask from '../../src/ScheduledTask';

import { logger } from './logger.fixture';
import { TASKS } from './tasks.fixture';
import { VALUES } from './values.fixture';

const defaultScheduledTask = new ScheduledTask(logger, TASKS.DEFAULT.execute);
const customScheduledTask = new ScheduledTask(logger, TASKS.CUSTOM.execute, VALUES.CUSTOM_INTERVAL);
const failingScheduledTask = new ScheduledTask(logger, TASKS.FAILING.execute, VALUES.CUSTOM_INTERVAL);
const slowScheduledTask = new ScheduledTask(logger, TASKS.SLOW.execute, VALUES.CUSTOM_INTERVAL);
const unknownScheduledTask = new ScheduledTask(logger, TASKS.CUSTOM.execute, VALUES.CUSTOM_INTERVAL);

export const SCHEDULED_TASKS =
{
    DEFAULT: defaultScheduledTask,
    CUSTOM: customScheduledTask,
    FAILING: failingScheduledTask,
    SLOW: slowScheduledTask,
    UNKNOWN: unknownScheduledTask // Not registered at any schedule manager
};
