
import { TestScheduleManager } from '../../fixtures';

export const SCHEDULE_MANAGERS =
{
    GENERAL: new TestScheduleManager(),
    REGISTERING: new TestScheduleManager(),
    STOPPING: new TestScheduleManager(),
    REPORTING: new TestScheduleManager(),
    FORGOTTEN: new TestScheduleManager(),
    FAILING: new TestScheduleManager(),
    GONE: new TestScheduleManager(),
    NOT_DISCONNECTING: new TestScheduleManager(),
    NOT_ADDED: new TestScheduleManager()
};
