
import type { ValidationScheme } from '@jitar/validation';

type RepositoryConfiguration =
{
    readonly directoryIndex?: string;
    readonly fallback?: string;
    readonly assetRoot?: string;
    readonly assets?: string[];
};

export default RepositoryConfiguration;

const validationScheme: ValidationScheme =
{
    directoryIndex: { type: 'string', required: false },
    fallback: { type: 'string', required: false },
    assetRoot: { type: 'string', required: false },
    assets: { type: 'list', required: false, items: { type: 'string' } }
};

export { validationScheme };
