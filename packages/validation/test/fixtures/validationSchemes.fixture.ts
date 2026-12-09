
import type { ValidationScheme } from '../../src';

export const VALIDATION_SCHEMES: Record<string, ValidationScheme> =
{
    STRING: {
        string: { type: 'string', required: true }
    },

    INTEGER: {
        integer: { type: 'integer', required: true }
    },

    REAL: {
        real: { type: 'real', required: true }
    },

    RANGED_INTEGER: {
        integer: { type: 'integer', required: true, minimum: 1, maximum: 10 }
    },

    RANGED_REAL: {
        real: { type: 'real', required: true, minimum: 0.5, maximum: 1.5 }
    },

    BOOLEAN: {
        boolean: { type: 'boolean', required: true }
    },

    URL: {
        url: { type: 'url', required: true }
    },

    OPTIONAL: {
        string: { type: 'string', required: false },
        url: { type: 'url' } // Optional by omission
    },

    GROUP: {
        group: {
            type: 'group',
            required: true,
            fields: {
                string: { type: 'string', required: true },
                integer: { type: 'integer', required: true },
                boolean: { type: 'boolean', required: true }
            }
        }
    },

    LIST: {
        list: {
            type: 'list',
            required: true,
            items: { type: 'string' }
        }
    },

    ENUM: {
        enum: {
            type: 'enum',
            required: true,
            options: ['one', 'two', 'three']
        }
    },

    NUMERIC_ENUM: {
        enum: {
            type: 'enum',
            required: true,
            options: [1, 2, 3]
        }
    },

    COMPLEX: {
        complex: {
            type: 'group',
            required: true,
            fields: {
                string: { type: 'string', required: true },
                integer: { type: 'integer', required: true },
                boolean: { type: 'boolean', required: true },
                list: {
                    type: 'list',
                    required: true,
                    items: { type: 'string' }
                }
            }
        }
    },

    MULTIPLE: {
        string: { type: 'string', required: true },
        integer: { type: 'integer', required: true }
    }
};
