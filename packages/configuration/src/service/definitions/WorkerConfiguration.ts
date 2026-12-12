
import type { ValidationScheme } from '@jitar/validation';

import IntervalLimits from './IntervalLimits';

type WorkerConfiguration =
{
    readonly gateway?: string;
    readonly segments: string[];
    readonly trustKey?: string;
    readonly reportInterval?: number;
};

export default WorkerConfiguration;

const validationScheme: ValidationScheme =
{
    gateway: { type: 'url', required: false },
    segments: { type: 'list', required: true, items: { type: 'string' } },
    trustKey: { type: 'string', required: false },
    reportInterval: { type: 'integer', required: false, minimum: IntervalLimits.MINIMUM, maximum: IntervalLimits.MAXIMUM }
};

export { validationScheme };
