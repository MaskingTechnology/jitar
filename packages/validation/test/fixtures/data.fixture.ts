
export const DATA =
{
    ROOT:
    {
        NULL: null, // Type of null is 'object'
        STRING: 'abc', // Must not be treated as an indexed object
        ARRAY: ['abc'] // Type of an array is 'object'
    },

    STRING:
    {
        VALID: { string: 'string' },
        INVALID: { string: 123 },
        MISSING: { string: undefined }
    },

    INTEGER:
    {
        VALID: { integer: 123 },
        INVALID: { integer: '123' },
        FRACTION: { integer: 123.45 },
        MISSING: { integer: undefined }
    },

    REAL:
    {
        VALID: { real: 123.45 },
        WHOLE: { real: 123 },
        INVALID: { real: '123.45' },
        MISSING: { real: undefined }
    },

    RANGED_INTEGER:
    {
        MINIMUM: { integer: 1 }, // Bounds are inclusive
        MAXIMUM: { integer: 10 },
        BELOW: { integer: 0 },
        ABOVE: { integer: 11 },
        FRACTION: { integer: 0.5 } // Only reports the type, not the range
    },

    RANGED_REAL:
    {
        MINIMUM: { real: 0.5 }, // Bounds are inclusive
        MAXIMUM: { real: 1.5 },
        BELOW: { real: 0.25 },
        ABOVE: { real: 1.75 }
    },

    BOOLEAN:
    {
        VALID: { boolean: true },
        FALSE: { boolean: false }, // Falsy, but not missing
        INVALID: { boolean: 'true' },
        MISSING: { boolean: undefined }
    },

    URL:
    {
        HTTPS: { url: 'https://example.com' },
        HTTP: { url: 'http://localhost:3000' },
        INVALID: { url: 'example.com' },
        NON_HTTP: { url: 'ftp://example.com' },
        NON_STRING: { url: 123 },
        MISSING: { url: undefined }
    },

    OPTIONAL:
    {
        ABSENT: {},
        NULL: { string: null } // Null is a value, not an absent value
    },

    GROUP:
    {
        VALID: { group: { string: 'string', integer: 123, boolean: true } },
        INVALID: { group: 'group' },
        NULL: { group: null }, // Type of null is 'object'
        ARRAY: { group: [] }, // Type of an array is 'object'
        INVALID_FIELD: { group: { string: 'string', integer: '123', boolean: true } },
        MISSING_FIELD: { group: { integer: 123, boolean: true } }, // Misses the string
        EXTRA_FIELD: { group: { string: 'string', integer: 123, boolean: true, extra: 'extra' } },
        MISSING: { group: undefined }
    },

    LIST:
    {
        VALID: { list: ['item1', 'item2', 'item3'] },
        EMPTY: { list: [] },
        INVALID: { list: 'item1' },
        INVALID_ITEMS: { list: ['item1', 123, 456] },
        UNDEFINED_ITEM: { list: ['item1', undefined, 'item3'] },
        NULL_ITEM: { list: ['item1', null, 'item3'] }, // Null is a value, not a missing item
        SPARSE: { list: ['item1', , 'item3'] }, // Hole at index 1
        MISSING: { list: undefined }
    },

    ENUM:
    {
        VALID: { enum: 'two' },
        INVALID: { enum: 'four' },
        MISSING: { enum: undefined }
    },

    NUMERIC_ENUM:
    {
        VALID: { enum: 2 },
        STRING: { enum: '2' } // Must not be coerced
    },

    COMPLEX:
    {
        VALID: { complex: { string: 'string', integer: 123, boolean: true, list: ['item1', 'item2', 'item3'] } },
        INVALID_LIST_ITEM: { complex: { string: 'string', integer: 123, boolean: true, list: ['item1', 123, 'item3'] } }
    },

    MULTIPLE:
    {
        INVALID: { string: 123, integer: undefined, extra: 'extra' }
    },

    EXTRA: { string: 'string', extra: 'extra' }
};
