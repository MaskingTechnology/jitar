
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

const circularObject: Record<string, unknown> = { key: 'value' };
circularObject.self = circularObject;

const sharedObject = { key: 'value' };

const errorWithSelfCause = new Error('error');
errorWithSelfCause.cause = errorWithSelfCause;

const errorWithLoopingCause = new Error('error');
errorWithLoopingCause.cause = new Error('cause', { cause: errorWithLoopingCause });

const sharedError = new Error('error');

const circularArray: unknown[] = ['value'];
circularArray.push(circularArray);

const circularMap = new Map<string, unknown>([['key', 'value']]);
circularMap.set('self', circularMap);

const circularArrayObject: unknown[] = [];
circularArrayObject.push({ back: circularArrayObject });

const errorWithCircularObjectCause = new Error('error');
errorWithCircularObjectCause.cause = { back: errorWithCircularObjectCause };

// An object key without toString or valueOf cannot be converted to a property key
const unformattableMap = new Map([[Object.create(null), 'value']]);

export const INPUT =
{
    STRING: 'value',
    NUMBER: 1,
    BOOLEAN: true,
    OBJECT: { key: 'value' },
    NESTED_OBJECT: { key: { key: { key: 'value' } } },
    CIRCULAR_OBJECT: circularObject,
    SHARED_REFERENCE_OBJECT: { first: sharedObject, second: sharedObject },
    BIGINT_OBJECT: { key: 1n },
    ERROR_OBJECT: { key: new Error('error') },
    MAP: new Map([['key', 'value']]),
    NESTED_MAP: { key: new Map([['key', 'value']]) },
    CIRCULAR_MAP: circularMap,
    UNFORMATTABLE_MAP: unformattableMap,
    SET: new Set(['value1', 'value2']),
    NESTED_SET: { key: new Set(['value1', 'value2']) },
    ARRAY: ['value1', 'value2'],
    NESTED_ARRAY: ['value', ['value', ['value']]],
    CIRCULAR_ARRAY: circularArray,
    CIRCULAR_ARRAY_OBJECT: circularArrayObject,
    SHARED_REFERENCE_ARRAY: [sharedError, sharedError],
    FUNCTION: () => 'value',
    UNDEFINED: undefined,
    NULL: null,
    ERROR: error,
    ERROR_WITHOUT_MESSAGE: new TypeError(),
    ERROR_WITH_CAUSE: errorWithCause,
    ERROR_WITH_NESTED_CAUSE: errorWithNestedCause,
    ERROR_WITH_SELF_CAUSE: errorWithSelfCause,
    ERROR_WITH_LOOPING_CAUSE: errorWithLoopingCause,
    ERROR_WITH_CIRCULAR_OBJECT_CAUSE: errorWithCircularObjectCause,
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
    CIRCULAR_OBJECT: createPattern('INFO', '{"key":"value","self":"[Circular]"}'),
    SHARED_REFERENCE_OBJECT: createPattern('INFO', '{"first":{"key":"value"},"second":{"key":"value"}}'),
    BIGINT_OBJECT: createPattern('INFO', '{"key":"1"}'),
    ERROR_OBJECT: createPattern('INFO', '{"key":"error"}'),
    MAP: createPattern('INFO', '{"key":"value"}'),
    NESTED_MAP: createPattern('INFO', '{"key":{"key":"value"}}'),
    CIRCULAR_MAP: createPattern('INFO', '{"key":"value","self":"[Circular]"}'),
    UNFORMATTABLE_MAP: createPattern('INFO', '[Unformattable]'),
    SET: createPattern('INFO', '["value1","value2"]'),
    NESTED_SET: createPattern('INFO', '{"key":["value1","value2"]}'),
    ARRAY: createPattern('INFO', '[\n  value1,\n  value2\n]'),
    NESTED_ARRAY: createPattern('INFO', '[\n  value,\n  [\n    value,\n    [\n      value\n    ]\n  ]\n]'),
    CIRCULAR_ARRAY: createPattern('INFO', '[\n  value,\n  [Circular]\n]'),
    CIRCULAR_ARRAY_OBJECT: createPattern('INFO', '[\n  {"back":"[Circular]"}\n]'),
    SHARED_REFERENCE_ARRAY: createPattern('INFO', '[\n  Error: error,\n  Error: error\n]'),
    FUNCTION: createPattern('INFO', 'function'),
    UNDEFINED: createPattern('INFO', 'undefined'),
    NULL: createPattern('INFO', 'null'),
    ERROR: createPattern('INFO', 'Error: error'),
    ERROR_WITHOUT_MESSAGE: createPattern('INFO', 'TypeError'),
    ERROR_WITH_CAUSE: createPattern('INFO', 'Error: error\n=>    cause'),
    ERROR_WITH_NESTED_CAUSE: createPattern('INFO', 'Error: error\n=>    Error: cause\n=>        root cause'),
    ERROR_WITH_SELF_CAUSE: createPattern('INFO', 'Error: error\n=>    [Circular]'),
    ERROR_WITH_LOOPING_CAUSE: createPattern('INFO', 'Error: error\n=>    Error: cause\n=>        [Circular]'),
    ERROR_WITH_CIRCULAR_OBJECT_CAUSE: createPattern('INFO', 'Error: error\n=>    {"back":"[Circular]"}'),
    MULTIPLE_VALUES: createPattern('INFO', 'value 1 true')
};
