
import { TestScheduleManager } from '../../fixtures';

export const SCHEDULE_MANAGERS =
{
    GENERAL: new TestScheduleManager(),
    STARTING: new TestScheduleManager(),
    STOPPING: new TestScheduleManager(),
    MONITORING: new TestScheduleManager(),
    FAILING_START: new TestScheduleManager(),
    FAILING_STOP: new TestScheduleManager()
};
