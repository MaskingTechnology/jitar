
import type { ValidationScheme } from '@jitar/validation';

type HttpConfiguration =
{
    readonly bodyLimit?: number;
    readonly proxied?: boolean;
    readonly fileCacheControl?: string;
    readonly rpcCacheControl?: string;
};

export default HttpConfiguration;

const validationScheme: ValidationScheme =
{
    bodyLimit: { type: 'integer', required: false },
    proxied: { type: 'boolean', required: false },
    fileCacheControl: { type: 'string', required: false },
    rpcCacheControl: { type: 'string', required: false }
};

export { validationScheme };
