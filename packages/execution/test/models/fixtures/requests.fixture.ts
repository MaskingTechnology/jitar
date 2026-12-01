
import RunModes from '../../../src/definitions/RunModes';

import Request from '../../../src/models/Request';

import { VERSIONS } from './versions.fixture';

function createRequest(): Request
{
    const args = new Map<string, unknown>([['name', 'John Doe']]);
    const headers = new Map<string, string>([['content-type', 'application/json']]);

    return new Request('greet', VERSIONS.ACTUAL, args, headers, RunModes.NORMAL);
}

function createMixedCaseRequest(): Request
{
    const headers = new Map<string, string>([['Content-Type', 'application/json']]);

    return new Request('greet', VERSIONS.ACTUAL, new Map(), headers, RunModes.NORMAL);
}

// Every mutating test gets its own instance, so the tests don't influence each other
export const REQUESTS =
{
    GENERAL: createRequest(),
    CLEAR_ARGUMENTS: createRequest(),
    SET_ARGUMENT: createRequest(),
    REMOVE_ARGUMENT: createRequest(),
    CLEAR_HEADERS: createRequest(),
    SET_HEADER: createRequest(),
    REMOVE_HEADER: createRequest(),
    MIXED_CASE_HEADERS: createMixedCaseRequest(),
    SOURCE: createRequest()
};
