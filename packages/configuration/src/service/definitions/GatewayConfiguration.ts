
import type { ValidationScheme } from '@jitar/validation';

type GatewayConfiguration =
{
    readonly monitorInterval?: number;
    readonly trustKey?: string;
};

export default GatewayConfiguration;

const validationScheme: ValidationScheme =
{
    monitorInterval: { type: 'integer', required: false },
    trustKey: { type: 'string', required: false }
};

export { validationScheme };
