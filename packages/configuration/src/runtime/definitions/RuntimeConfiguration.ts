
import type { ValidationScheme } from '@jitar/validation';

type RuntimeConfiguration =
{
    readonly source: string;
    readonly target: string;
    readonly segments: string;
    readonly resources: string;

    readonly build:
    {
        readonly ignore: string[];
    }

    readonly meta:
    {
        readonly root: string;
        readonly configFile: string;
    }
};

export default RuntimeConfiguration;

const DefaultValues =
{
    FILENAME: './jitar.json',
    SOURCE: './src',
    TARGET: './dist',
    SEGMENTS: './segments',
    RESOURCES: './resources',
    BUILD_IGNORE: []
} as const;

const validationScheme: ValidationScheme =
{
    source: { type: 'string', required: false },
    target: { type: 'string', required: false },
    segments: { type: 'string', required: false },
    resources: { type: 'string', required: false },

    build: {
        type: 'group',
        fields: {
            ignore: { type: 'list', items: { type: 'string' }, required: false },
        },
        required: false
    }
};

export { DefaultValues, validationScheme };
