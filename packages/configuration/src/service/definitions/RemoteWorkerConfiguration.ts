
import type { ValidationScheme } from '@jitar/validation';

type RemoteWorkerConfiguration =
{
    readonly unavailableThreshold?: number;
    readonly stoppedThreshold?: number;
};

export default RemoteWorkerConfiguration;

const validationScheme: ValidationScheme =
{
    unavailableThreshold: { type: 'integer', required: false },
    stoppedThreshold: { type: 'integer', required: false }
};

export { validationScheme };
