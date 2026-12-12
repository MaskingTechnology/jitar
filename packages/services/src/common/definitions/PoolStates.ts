
const PoolStates =
{
    CREATED: 'created',
    STARTED: 'started',
    STOPPED: 'stopped'
} as const;

type PoolState = typeof PoolStates[keyof typeof PoolStates];

export default PoolStates;
export type { PoolState };
