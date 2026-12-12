
import { Request, type RunMode, RunModes, Version } from '@jitar/execution';

import { VALUES } from './values.fixture';

function createRequest(fqn: string, args = new Map<string, unknown>(), headers = new Map<string, string>(), mode: RunMode = RunModes.NORMAL): Request
{
    return new Request(fqn, new Version(1, 2, 3), args, headers, mode);
}

const textRequest = createRequest('text', new Map([['name', 'John']]), new Map([['x-custom', 'value']]));
const dryTextRequest = createRequest('text', new Map([['name', 'John']]), new Map(), RunModes.DRY);

// Arrives with a content type of its own, which the remote must not change
const withContentTypeRequest = createRequest('text', new Map(), new Map([['content-type', 'text/plain']]));
const jsonRequest = createRequest('json');
const booleanRequest = createRequest('boolean');
const numberRequest = createRequest('number');
const nullRequest = createRequest('null');
const undefinedRequest = createRequest('undefined');
const jitarContentTypeRequest = createRequest('jitarContentType');
const jsonWithCharsetRequest = createRequest('jsonWithCharset');

// Responds with a content type that only looks like a known one
const lookAlikeRequest = createRequest('lookAlike');
const transportHeadersRequest = createRequest('transportHeaders');
const redirectRequest = createRequest('redirect');
const badRequest = createRequest('badRequest');
const specialCharactersRequest = createRequest(VALUES.FQNS.SPECIAL_CHARACTERS);

export const REQUESTS =
{
    TEXT: textRequest,
    DRY_TEXT: dryTextRequest,
    WITH_CONTENT_TYPE: withContentTypeRequest,
    JSON: jsonRequest,
    BOOLEAN: booleanRequest,
    NUMBER: numberRequest,
    NULL: nullRequest,
    UNDEFINED: undefinedRequest,
    JITAR_CONTENT_TYPE: jitarContentTypeRequest,
    JSON_WITH_CHARSET: jsonWithCharsetRequest,
    LOOK_ALIKE: lookAlikeRequest,
    TRANSPORT_HEADERS: transportHeadersRequest,
    REDIRECT: redirectRequest,
    BAD_REQUEST: badRequest,
    SPECIAL_CHARACTERS: specialCharactersRequest
};
