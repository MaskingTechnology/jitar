
import MemoryTask from './MemoryTask';
import { VALUES } from './values.fixture';

const defaultTask = new MemoryTask();
const customTask = new MemoryTask();
const failingTask = new MemoryTask(new Error(VALUES.FAILURE_MESSAGE));
const firstTask = new MemoryTask();
const secondTask = new MemoryTask();
const newTask = new MemoryTask();
const slowTask = new MemoryTask(undefined, VALUES.TASK_DURATION);
const longTask = new MemoryTask(undefined, VALUES.LONG_TASK_DURATION);

export const TASKS =
{
    DEFAULT: defaultTask,
    CUSTOM: customTask,
    FAILING: failingTask,
    FIRST: firstTask,
    SECOND: secondTask,
    NEW: newTask,
    SLOW: slowTask,
    LONG: longTask
};
