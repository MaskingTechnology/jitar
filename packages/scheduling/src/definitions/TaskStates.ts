
const TaskStates =
{
    SCHEDULED: 'scheduled',
    EXECUTING: 'executing',
    STOPPING: 'stopping',
    STOPPED: 'stopped'
} as const;

type Keys = keyof typeof TaskStates;
type TaskState = typeof TaskStates[Keys];

export default TaskStates;
export type { TaskState };
