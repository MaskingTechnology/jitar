
export const VALUES =
{
    MESSAGES:
    {
        INVALID_DATA: `Data is not an object`,
        INVALID_STRING: `Field 'string' is not a string`,
        MISSING_STRING: `Field 'string' is required`,
        INVALID_INTEGER: `Field 'integer' is not an integer`,
        MISSING_INTEGER: `Field 'integer' is required`,
        INVALID_REAL: `Field 'real' is not a real number`,
        MISSING_REAL: `Field 'real' is required`,
        INTEGER_BELOW_MINIMUM: `Field 'integer' is less than 1`,
        INTEGER_ABOVE_MAXIMUM: `Field 'integer' is greater than 10`,
        REAL_BELOW_MINIMUM: `Field 'real' is less than 0.5`,
        REAL_ABOVE_MAXIMUM: `Field 'real' is greater than 1.5`,
        INVALID_BOOLEAN: `Field 'boolean' is not a boolean`,
        MISSING_BOOLEAN: `Field 'boolean' is required`,
        INVALID_URL: `Field 'url' is not a valid URL`,
        MISSING_URL: `Field 'url' is required`,
        INVALID_GROUP: `Field 'group' is not an object`,
        INVALID_GROUP_FIELD: `Field 'group.integer' is not an integer`,
        MISSING_GROUP_FIELD: `Field 'group.string' is required`,
        EXTRA_GROUP_FIELD: `Unknown field 'group.extra'`,
        MISSING_GROUP: `Field 'group' is required`,
        INVALID_LIST: `Field 'list' is not a list`,
        INVALID_LIST_ITEM_1: `Field 'list.1' is not a string`,
        INVALID_LIST_ITEM_2: `Field 'list.2' is not a string`,
        MISSING_LIST_ITEM_1: `Field 'list.1' is required`,
        MISSING_LIST: `Field 'list' is required`,
        INVALID_ENUM_ITEM: `Field 'enum' is not one of: one, two, three`,
        INVALID_NUMERIC_ENUM_ITEM: `Field 'enum' is not one of: 1, 2, 3`,
        MISSING_ENUM: `Field 'enum' is required`,
        INVALID_COMPLEX_LIST_ITEM: `Field 'complex.list.1' is not a string`,
        EXTRA_FIELD: `Unknown field 'extra'`
    }
};
