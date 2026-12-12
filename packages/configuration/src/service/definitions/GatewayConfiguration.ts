
import type { ValidationScheme } from '@jitar/validation';

import IntervalLimits from './IntervalLimits';

type GatewayConfiguration =
{
    readonly monitorInterval?: number;
    readonly trustKey?: string;
};

export default GatewayConfiguration;

const validationScheme: ValidationScheme =
{
    monitorInterval: { type: 'integer', required: false, minimum: IntervalLimits.MINIMUM, maximum: IntervalLimits.MAXIMUM },
    trustKey: { type: 'string', required: false }
};

export { validationScheme };
