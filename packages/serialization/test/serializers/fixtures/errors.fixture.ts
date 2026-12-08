
// Is not known by the class resolver
class CustomError extends Error {}

class MessageError extends Error
{
    constructor(message: string)
    {
        super(message);
    }
}

class DefaultMessageError extends Error
{
    constructor(message = 'Default message')
    {
        super(message);
    }
}

class CodeError extends Error
{
    readonly #code: string;

    constructor(code: string)
    {
        super(`Failed with code '${code}'`);

        this.#code = code;
    }

    get code() { return this.#code; }
}

const plainError = new Error('plain');
const evalError = new EvalError('eval');
const rangeError = new RangeError('range');
const referenceError = new ReferenceError('reference');
const syntaxError = new SyntaxError('syntax');
const typeError = new TypeError('type');
const uriError = new URIError('uri');
const innerError = new Error('inner');
const aggregateError = new AggregateError([innerError], 'aggregate');
const causedError = new Error('caused', { cause: 'reason' });
const errorCausedError = new Error('caused', { cause: innerError });
const mapCausedError = new Error('caused', { cause: new Map([[1, 2]]) });

plainError.stack = undefined;
evalError.stack = undefined;
rangeError.stack = undefined;
referenceError.stack = undefined;
syntaxError.stack = undefined;
typeError.stack = undefined;
uriError.stack = undefined;
causedError.stack = undefined;
errorCausedError.stack = undefined;
mapCausedError.stack = undefined;
innerError.stack = undefined;
aggregateError.stack = undefined;

const messageError = new MessageError('custom');
const defaultMessageError = new DefaultMessageError('custom');
const codeError = new CodeError('E1');
const causedMessageError = new MessageError('custom');

// The cause is an own property set by the native constructor, which these classes don't pass on
Object.defineProperty(causedMessageError, 'cause', { value: innerError, writable: true, enumerable: false, configurable: true });

messageError.stack = undefined;
defaultMessageError.stack = undefined;
codeError.stack = undefined;
causedMessageError.stack = undefined;

const serializedPlainError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'plain', cause: undefined };
const serializedEvalError = { serialized: true, name: 'Error', type: 'EvalError', stack: undefined, message: 'eval', cause: undefined };
const serializedRangeError = { serialized: true, name: 'Error', type: 'RangeError', stack: undefined, message: 'range', cause: undefined };
const serializedReferenceError = { serialized: true, name: 'Error', type: 'ReferenceError', stack: undefined, message: 'reference', cause: undefined };
const serializedSyntaxError = { serialized: true, name: 'Error', type: 'SyntaxError', stack: undefined, message: 'syntax', cause: undefined };
const serializedTypeError = { serialized: true, name: 'Error', type: 'TypeError', stack: undefined, message: 'type', cause: undefined };
const serializedURIError = { serialized: true, name: 'Error', type: 'URIError', stack: undefined, message: 'uri', cause: undefined };
const serializedCausedError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'caused', cause: 'reason' };
const serializedInnerError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'inner', cause: undefined };
const serializedAggregateError = { serialized: true, name: 'Error', type: 'AggregateError', stack: undefined, message: 'aggregate', cause: undefined, errors: [serializedInnerError] };
const serializedErrorCausedError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'caused', cause: serializedInnerError };
const serializedMapCausedError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'caused', cause: { serialized: true, name: 'Map', entries: { keys: [1], values: [2] } } };

// The constructor parameter of a message error isn't a readable member, so only the error part holds the message
const serializedMessageError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'custom', cause: undefined, instance: { serialized: true, name: 'class', key: 'MessageError', args: { '0': undefined }, fields: {} } };
const serializedDefaultMessageError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'custom', cause: undefined, instance: { serialized: true, name: 'class', key: 'DefaultMessageError', args: { '0': undefined }, fields: {} } };
const serializedCodeError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: "Failed with code 'E1'", cause: undefined, instance: { serialized: true, name: 'class', key: 'CodeError', args: { '0': 'E1' }, fields: {} } };
const serializedCausedMessageError = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'custom', cause: serializedInnerError, instance: { serialized: true, name: 'class', key: 'MessageError', args: { '0': undefined }, fields: {} } };
const serializedNonErrorInstance = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'custom', cause: undefined, instance: { serialized: true, name: 'class', key: 'Data', args: {}, fields: {} } };

const nonObject = 42;
const customError = new CustomError('hello');
const otherClass = new Map();

const notSerialized = { name: 'Error', type: 'Error', stack: undefined, message: 'error', cause: undefined };
const invalidName = { serialized: true, name: 'CustomError', type: 'Error', stack: undefined, message: 'error', cause: undefined };
const invalidType = { serialized: true, name: 'Error', type: 'CustomError', stack: undefined, message: 'error', cause: undefined };

// Globals that are not built-in errors (toString is inherited by globalThis), and a type that is not a string
const globalType = { serialized: true, name: 'Error', type: 'Object', stack: undefined, message: 'error', cause: undefined };
const inheritedGlobalType = { serialized: true, name: 'Error', type: 'toString', stack: undefined, message: 'error', cause: undefined };
const nonStringType = { serialized: true, name: 'Error', type: 42, stack: undefined, message: 'error', cause: undefined };
const invalidErrors = { serialized: true, name: 'Error', type: 'AggregateError', stack: undefined, message: 'error', cause: undefined, errors: {} };
const invalidInstance = { serialized: true, name: 'Error', type: 'Error', stack: undefined, message: 'error', cause: undefined, instance: { serialized: true, name: 'class', key: 'MessageError' } };

export const ERRORS =
{
    MessageError, DefaultMessageError, CodeError,
    MESSAGE_CUSTOM: messageError,
    MESSAGE_CUSTOM_SERIALIZED: serializedMessageError,
    DEFAULT_MESSAGE_CUSTOM: defaultMessageError,
    DEFAULT_MESSAGE_CUSTOM_SERIALIZED: serializedDefaultMessageError,
    CODE_CUSTOM: codeError,
    CODE_CUSTOM_SERIALIZED: serializedCodeError,
    CAUSED_CUSTOM: causedMessageError,
    CAUSED_CUSTOM_SERIALIZED: serializedCausedMessageError,
    NON_ERROR_INSTANCE_SERIALIZED: serializedNonErrorInstance,
    INVALID_INSTANCE: invalidInstance,
    GLOBAL_TYPE: globalType,
    INHERITED_GLOBAL_TYPE: inheritedGlobalType,
    NON_STRING_TYPE: nonStringType,
    PLAIN: plainError,
    PLAIN_SERIALIZED: serializedPlainError,
    EVAL: evalError,
    EVAL_SERIALIZED: serializedEvalError,
    RANGE: rangeError,
    RANGE_SERIALIZED: serializedRangeError,
    REFERENCE: referenceError,
    REFERENCE_SERIALIZED: serializedReferenceError,
    SYNTAX: syntaxError,
    SYNTAX_SERIALIZED: serializedSyntaxError,
    TYPE: typeError,
    TYPE_SERIALIZED: serializedTypeError,
    URI: uriError,
    URI_SERIALIZED: serializedURIError,
    AGGREGATE: aggregateError,
    AGGREGATE_SERIALIZED: serializedAggregateError,
    CAUSED: causedError,
    CAUSED_SERIALIZED: serializedCausedError,
    ERROR_CAUSED: errorCausedError,
    ERROR_CAUSED_SERIALIZED: serializedErrorCausedError,
    MAP_CAUSED: mapCausedError,
    MAP_CAUSED_SERIALIZED: serializedMapCausedError,
    NON_OBJECT: nonObject,
    CUSTOM: customError,
    OTHER_CLASS: otherClass,
    NOT_SERIALIZED: notSerialized,
    INVALID_NAME: invalidName,
    INVALID_TYPE: invalidType,
    INVALID_ERRORS: invalidErrors
};
