
import { Request, RunModes, Version } from '@jitar/execution';

function createRequest(fqn: string, args = new Map<string, unknown>()): Request
{
    return new Request(fqn, new Version(1, 2, 3), args, new Map(), RunModes.NORMAL);
}

const textRequest = createRequest('text', new Map([['name', 'John']]));
const jsonRequest = createRequest('json');
const booleanRequest = createRequest('boolean');
const numberRequest = createRequest('number');
const nullRequest = createRequest('null');
const undefinedRequest = createRequest('undefined');
const jitarContentTypeRequest = createRequest('jitarContentType');
const redirectRequest = createRequest('redirect');
const badRequest = createRequest('badRequest');

export const REQUESTS =
{
    TEXT: textRequest,
    JSON: jsonRequest,
    BOOLEAN: booleanRequest,
    NUMBER: numberRequest,
    NULL: nullRequest,
    UNDEFINED: undefinedRequest,
    JITAR_CONTENT_TYPE: jitarContentTypeRequest,
    REDIRECT: redirectRequest,
    BAD_REQUEST: badRequest
};
