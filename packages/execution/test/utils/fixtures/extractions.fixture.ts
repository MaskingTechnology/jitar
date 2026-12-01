
// Expected results of extracting the ARGUMENTS for the PARAMETERS

export const EXTRACTIONS =
{
    NONE: [],

    NAMED_ALL: [1, 'John Doe', 42],
    NAMED_OPTIONAL: [1, 'John Doe', undefined],

    ARRAY_ALL: [['foo', 'bar']],
    ARRAY_OPTIONAL: [['foo', undefined]],

    OBJECT_ALL: [{ query: 'foo', sort: 'bar' }],
    OBJECT_OPTIONAL: [{ query: 'foo', sort: undefined }],

    MIXED_ALL: [1, ['John Doe', 42], { query: 'foo', sort: 'bar' }],
    MIXED_OPTIONAL: [1, ['John Doe', undefined], { query: 'foo', sort: undefined }],

    NESTED_ARRAY_ALL: [[1, ['John Doe', 42], { query: 'foo', sort: 'bar' }]],
    NESTED_ARRAY_OPTIONAL: [[1, ['John Doe', undefined], undefined]],

    NESTED_OBJECT_ALL: [{ id: 1, person: ['John Doe', 42], filter: { query: 'foo', sort: 'bar' } }],
    NESTED_OBJECT_OPTIONAL: [{ id: 1, person: ['John Doe', undefined], filter: undefined }],

    REST: ['foo', 'bar'], // Top-level rest values are spread into separate values
    REST_ARRAY: [['John Doe', ['foo', 'bar']]],
    REST_OBJECT: [{ name: 'John Doe', '...rest': { first: 'foo', second: 'bar' } }],

    OPTIONAL_ARGUMENTS: [1, 'John Doe', 42],
    OPTIONAL_ARGUMENTS_EXTRA: [1, 'John Doe', undefined]
};
