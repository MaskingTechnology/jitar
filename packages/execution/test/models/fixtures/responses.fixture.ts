
import StatusCodes from '../../../src/definitions/StatusCodes';

import Response from '../../../src/models/Response';

function createResponse(): Response
{
    const headers = new Map<string, string>([['content-type', 'application/json']]);

    return new Response(StatusCodes.OK, 'result', headers);
}

function createMixedCaseResponse(): Response
{
    const headers = new Map<string, string>([['Content-Type', 'application/json']]);

    return new Response(StatusCodes.OK, 'result', headers);
}

// Every mutating test gets its own instance, so the tests don't influence each other
export const RESPONSES =
{
    GENERAL: createResponse(),
    DEFAULTS: new Response(StatusCodes.OK),
    SET_RESULT: createResponse(),
    CLEAR_HEADERS: createResponse(),
    SET_HEADER: createResponse(),
    REMOVE_HEADER: createResponse(),
    MIXED_CASE_HEADERS: createMixedCaseResponse(),
    SOURCE: createResponse()
};
