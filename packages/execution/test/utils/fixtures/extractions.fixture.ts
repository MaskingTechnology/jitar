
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

    NESTED_ARRAY_OPTIONAL_OUTER: [undefined],
    NESTED_OBJECT_OPTIONAL_OUTER: [undefined],

    REST: ['foo', 'bar'], // Top-level rest values are spread into separate values
    REST_OMITTED: [], // An omitted top-level rest adds no values, so the function receives an empty rest array
    REST_ARRAY: [['John Doe', 'foo', 'bar']], // Rest values are merged into the destructured value
    REST_ARRAY_EMPTY: [['John Doe']],
    REST_ARRAY_OMITTED: [undefined],
    REST_OBJECT: [{ name: 'John Doe', first: 'foo', second: 'bar' }], // Rest values are merged into the destructured value
    REST_OBJECT_EMPTY: [{ name: 'John Doe' }],
    REST_OBJECT_CONFLICT: [{ name: 'John Doe', first: 'foo' }], // Named variables take precedence
    REST_OBJECT_OMITTED: [undefined],

    OPTIONAL_ARGUMENTS: [1, 'John Doe', 42],
    OPTIONAL_ARGUMENTS_EXTRA: [1, 'John Doe', undefined],
    OPTIONAL_ARGUMENTS_DESTRUCTURED: [{ query: 'foo', sort: undefined }] // Optional arguments only match top-level parameters
};
