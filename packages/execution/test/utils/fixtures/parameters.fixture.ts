
import ArrayParameter from '../../../src/models/ArrayParameter';
import NamedParameter from '../../../src/models/NamedParameter';
import ObjectParameter from '../../../src/models/ObjectParameter';

export const PARAMETERS =
{
    NONE: [],
    NAMED: [new NamedParameter('id', false), new NamedParameter('name', false), new NamedParameter('age', true)],
    ARRAY: [new ArrayParameter([new NamedParameter('query', false), new NamedParameter('sort', true)])],
    OBJECT: [new ObjectParameter([new NamedParameter('query', false), new NamedParameter('sort', true)])],
    MIXED: [
        new NamedParameter('id', false),
        new ArrayParameter([new NamedParameter('name', false), new NamedParameter('age', true)]),
        new ObjectParameter([new NamedParameter('query', false), new NamedParameter('sort', true)])
    ],
    NESTED_ARRAY: [
        new ArrayParameter([
            new NamedParameter('id', false),
            new ArrayParameter([new NamedParameter('name', false), new NamedParameter('age', true)]),
            new ObjectParameter([new NamedParameter('query', false), new NamedParameter('sort', false)], undefined, true)
        ])
    ],
    NESTED_OBJECT: [
        new ObjectParameter([
            new NamedParameter('id', false),
            new ArrayParameter([new NamedParameter('name', false), new NamedParameter('age', true)], 'person'),
            new ObjectParameter([new NamedParameter('query', false), new NamedParameter('sort', false)], 'filter', true)
        ])
    ],
    NESTED_ARRAY_OPTIONAL_OUTER: [
        new ArrayParameter([
            new NamedParameter('id', false),
            new ObjectParameter([new NamedParameter('name', false), new NamedParameter('age', false)])
        ], undefined, true)
    ],
    NESTED_OBJECT_OPTIONAL_OUTER: [
        new ObjectParameter([
            new NamedParameter('id', false),
            new ObjectParameter([new NamedParameter('name', false), new NamedParameter('age', false)], 'person')
        ], undefined, true)
    ],
    REST: [new NamedParameter('...rest', false)],
    REST_OPTIONAL: [new NamedParameter('...rest', true)],
    REST_ARRAY: [new ArrayParameter([new NamedParameter('name', false), new NamedParameter('...rest', true)])],
    REST_ARRAY_OPTIONAL: [new ArrayParameter([new NamedParameter('name', false), new NamedParameter('...rest', false)], undefined, true)],
    REST_OBJECT: [new ObjectParameter([new NamedParameter('name', false), new NamedParameter('...rest', true)])],
    REST_OBJECT_OPTIONAL: [new ObjectParameter([new NamedParameter('name', false), new NamedParameter('...rest', false)], undefined, true)]
};
