
import ClassNotFound from '../../src/errors/ClassNotFound';
import ClassNotResolvable from '../../src/errors/ClassNotResolvable';
import CyclicReferenceFound from '../../src/errors/CyclicReferenceFound';
import InvalidClass from '../../src/errors/InvalidClass';
import MaximumDepthExceeded from '../../src/errors/MaximumDepthExceeded';
import MaximumInputDepthExceeded from '../../src/errors/MaximumInputDepthExceeded';
import NoDeserializerFound from '../../src/errors/NoDeserializerFound';
import NoSerializerFound from '../../src/errors/NoSerializerFound';
import ParentSerializerNotSet from '../../src/errors/ParentSerializerNotSet';
import InvalidBigIntString from '../../src/serializers/errors/InvalidBigIntString';
import InvalidBufferString from '../../src/serializers/errors/InvalidBufferString';
import InvalidDateString from '../../src/serializers/errors/InvalidDateString';
import InvalidRegExp from '../../src/serializers/errors/InvalidRegExp';
import InvalidTemporalString from '../../src/serializers/errors/InvalidTemporalString';
import InvalidTemporalType from '../../src/serializers/errors/InvalidTemporalType';
import InvalidTypedArray from '../../src/serializers/errors/InvalidTypedArray';
import InvalidUrlString from '../../src/serializers/errors/InvalidUrlString';
import TemporalNotSupported from '../../src/serializers/errors/TemporalNotSupported';

// Caused by the input of a request, so they map to status 400
const inputErrors = [
    new ClassNotFound('Unknown'),
    new InvalidClass('Unknown'),
    new MaximumInputDepthExceeded(1),
    new NoDeserializerFound('object'),
    new InvalidBigIntString('a'),
    new InvalidBufferString('%'),
    new InvalidDateString('a'),
    new InvalidRegExp('(', ''),
    new InvalidTemporalString('PlainDate', 'a'),
    new InvalidTemporalType('Unknown'),
    new InvalidTypedArray('Uint8Array'),
    new InvalidUrlString('a')
];

// Valid input this runtime can't handle, so it maps to status 501
const unsupportedErrors = [
    new TemporalNotSupported('PlainDate')
];

// Caused by the values of the server itself, so they map to status 500
const serverErrors = [
    new ClassNotResolvable('Unknown'),
    new CyclicReferenceFound('Object'),
    new MaximumDepthExceeded(1),
    new NoSerializerFound('function'),
    new ParentSerializerNotSet()
];

export const ERROR_CATEGORIES =
{
    INPUT: inputErrors,
    UNSUPPORTED: unsupportedErrors,
    SERVER: serverErrors
};

// Messages quote the value and use the type names as JavaScript writes them (Temporal, URL)
export const ERROR_MESSAGES =
{
    INVALID_TEMPORAL_STRING: { error: new InvalidTemporalString('PlainDate', 'a'), message: "Invalid Temporal 'PlainDate' string 'a'" },
    INVALID_TEMPORAL_TYPE: { error: new InvalidTemporalType('Unknown'), message: "Invalid Temporal type 'Unknown'" },
    INVALID_URL_STRING: { error: new InvalidUrlString('a'), message: "Invalid URL string 'a'" }
};
