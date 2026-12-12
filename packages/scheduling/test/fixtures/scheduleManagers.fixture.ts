
import ScheduleManager from '../../src/ScheduleManager';

import { logger } from './logger.fixture';
import { TASKS } from './tasks.fixture';
import { VALUES } from './values.fixture';

function createManager(stopTimeout?: number): ScheduleManager
{
    const manager = new ScheduleManager(logger, stopTimeout);

    manager.createTask(VALUES.FIRST_NAME, TASKS.FIRST.execute, VALUES.CUSTOM_INTERVAL);
    manager.createTask(VALUES.SECOND_NAME, TASKS.SECOND.execute, VALUES.CUSTOM_INTERVAL);

    return manager;
}

function createStartedManager(stopTimeout?: number): ScheduleManager
{
    const manager = createManager(stopTimeout);

    manager.start();

    return manager;
}

function createSlowManager(stopTimeout?: number): ScheduleManager
{
    const manager = createStartedManager(stopTimeout);

    manager.createTask(VALUES.SLOW_NAME, TASKS.SLOW.execute, VALUES.CUSTOM_INTERVAL);

    return manager;
}

// The lifecycle is one-shot, so every test builds its own manager
export const SCHEDULE_MANAGERS =
{
    CREATED: () => createManager(),
    STARTED: () => createStartedManager(),
    SLOW: () => createSlowManager(),
    LIMITED: () => createSlowManager(VALUES.STOP_TIMEOUT)
};
