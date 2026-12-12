
const LifecycleStates =
{
    CREATED: 'created',
    STARTING: 'starting',
    STARTED: 'started',
    STOPPING: 'stopping',
    STOPPED: 'stopped'
} as const;

type Keys = keyof typeof LifecycleStates;
type LifecycleState = typeof LifecycleStates[Keys];

export default LifecycleStates;
export type { LifecycleState };
