
import type { ValidationScheme } from '@jitar/validation';

import PortLimits from './PortLimits';

type HttpConfiguration =
{
    readonly host?: string;
    readonly port?: number;
    readonly bodyLimit?: number;
    readonly proxied?: boolean;
    readonly fileCacheControl?: string;
    readonly rpcCacheControl?: string;
};

export default HttpConfiguration;

const validationScheme: ValidationScheme =
{
    host: { type: 'string', required: false },
    port: { type: 'integer', required: false, minimum: PortLimits.MINIMUM, maximum: PortLimits.MAXIMUM },
    bodyLimit: { type: 'integer', required: false },
    proxied: { type: 'boolean', required: false },
    fileCacheControl: { type: 'string', required: false },
    rpcCacheControl: { type: 'string', required: false }
};

export { validationScheme };
