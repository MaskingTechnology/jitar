
import MemoryTask from './MemoryTask';
import { VALUES } from './values.fixture';

const defaultTask = new MemoryTask();
const customTask = new MemoryTask();
const failingTask = new MemoryTask(new Error(VALUES.FAILURE_MESSAGE));
const firstTask = new MemoryTask();
const secondTask = new MemoryTask();
const keptTask = new MemoryTask();
const removableTask = new MemoryTask();
const singleTask = new MemoryTask();
const slowTask = new MemoryTask(undefined, VALUES.TASK_DURATION);

export const TASKS =
{
    DEFAULT: defaultTask,
    CUSTOM: customTask,
    FAILING: failingTask,
    FIRST: firstTask,
    SECOND: secondTask,
    KEPT: keptTask,
    REMOVABLE: removableTask,
    SINGLE: singleTask,
    SLOW: slowTask
};
