
const timestampPattern = '\\[\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z\\]';

function escape(value: string): string
{
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Matches a complete log line: [timestamp][LEVEL] message
function createPattern(logLevel: string, message: string): RegExp
{
    return new RegExp(`^${timestampPattern}\\[${logLevel}\\] ${escape(message)}$`);
}

const error = new Error('error');
const errorWithCause = new Error('error', { cause: 'cause' });
const errorWithNestedCause = new Error('error', { cause: new Error('cause', { cause: 'root cause' }) });

export const INPUT =
{
    STRING: 'value',
    NUMBER: 1,
    BOOLEAN: true,
    OBJECT: { key: 'value' },
    NESTED_OBJECT: { key: { key: { key: 'value' } } },
    ARRAY: ['value1', 'value2'],
    NESTED_ARRAY: ['value', ['value', ['value']]],
    FUNCTION: () => 'value',
    UNDEFINED: undefined,
    NULL: null,
    ERROR: error,
    ERROR_WITH_CAUSE: errorWithCause,
    ERROR_WITH_NESTED_CAUSE: errorWithNestedCause,
    MULTIPLE_VALUES: ['value', 1, true]
};

export const OUTPUT =
{
    DEBUG_LEVEL: createPattern('DEBUG', 'value'),
    INFO_LEVEL: createPattern('INFO', 'value'),
    WARN_LEVEL: createPattern('WARN', 'value'),
    ERROR_LEVEL: createPattern('ERROR', 'value'),
    FATAL_LEVEL: createPattern('FATAL', 'value'),

    STRING: createPattern('INFO', 'value'),
    NUMBER: createPattern('INFO', '1'),
    BOOLEAN: createPattern('INFO', 'true'),
    OBJECT: createPattern('INFO', '{"key":"value"}'),
    NESTED_OBJECT: createPattern('INFO', '{"key":{"key":{"key":"value"}}}'),
    ARRAY: createPattern('INFO', '[\n  value1,\n  value2\n]'),
    NESTED_ARRAY: createPattern('INFO', '[\n  value,\n  [\n    value,\n    [\n      value\n    ]\n  ]\n]'),
    FUNCTION: createPattern('INFO', 'function'),
    UNDEFINED: createPattern('INFO', 'undefined'),
    NULL: createPattern('INFO', 'null'),
    ERROR: createPattern('INFO', 'error'),
    ERROR_WITH_CAUSE: createPattern('INFO', 'error\n=>    cause'),
    ERROR_WITH_NESTED_CAUSE: createPattern('INFO', 'error\n=>    cause\n=>        root cause'),
    MULTIPLE_VALUES: createPattern('INFO', 'value 1 true')
};
