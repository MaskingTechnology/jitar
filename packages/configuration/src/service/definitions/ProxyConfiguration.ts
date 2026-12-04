
import type { ValidationScheme } from '@jitar/validation';

type ProxyConfiguration =
{
    readonly gateway: string;
    readonly repository: string;
};

export default ProxyConfiguration;

const validationScheme: ValidationScheme =
{
    gateway: { type: 'url', required: true },
    repository: { type: 'url', required: true }
};

export { validationScheme };
