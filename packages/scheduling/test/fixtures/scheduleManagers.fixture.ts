
import ScheduleManager from '../../src/ScheduleManager';

import { logger } from './logger.fixture';
import { TASKS } from './tasks.fixture';
import { VALUES } from './values.fixture';

const emptyScheduleManager = new ScheduleManager(logger);

const generalScheduleManager = new ScheduleManager(logger);
generalScheduleManager.create(TASKS.FIRST.execute, VALUES.CUSTOM_INTERVAL);
generalScheduleManager.create(TASKS.SECOND.execute, VALUES.CUSTOM_INTERVAL);

const removeScheduleManager = new ScheduleManager(logger);
removeScheduleManager.create(TASKS.KEPT.execute, VALUES.CUSTOM_INTERVAL);
const removableScheduledTask = removeScheduleManager.create(TASKS.REMOVABLE.execute, VALUES.CUSTOM_INTERVAL);

const singleScheduleManager = new ScheduleManager(logger);
singleScheduleManager.create(TASKS.SINGLE.execute, VALUES.CUSTOM_INTERVAL);

export const SCHEDULE_MANAGERS =
{
    EMPTY: emptyScheduleManager,
    GENERAL: generalScheduleManager,
    REMOVE: removeScheduleManager,
    SINGLE: singleScheduleManager
};

export const REMOVABLE_SCHEDULED_TASK = removableScheduledTask;
