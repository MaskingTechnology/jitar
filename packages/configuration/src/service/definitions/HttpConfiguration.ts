
import type { ValidationScheme } from '@jitar/validation';

type HttpConfiguration =
{
    readonly bodyLimit?: number;
    readonly proxied?: boolean;
};

export default HttpConfiguration;

const validationScheme: ValidationScheme =
{
    bodyLimit: { type: 'integer', required: false },
    proxied: { type: 'boolean', required: false }
};

export { validationScheme };
