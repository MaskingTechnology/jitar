
import { RunModes } from '@jitar/execution';

import type RunRequest from '../../../src/server/types/RunRequest';

function createRunRequest(fqn: string, args: Record<string, unknown> = {}, headers: Record<string, string> = {}, version?: string): RunRequest
{
    return { fqn, version, args, headers, mode: RunModes.NORMAL };
}

// Header values arrive untyped from the transport, so they may hold a number or undefined
const untypedHeaders = { 'x-number': 1, 'x-undefined': undefined } as unknown as Record<string, string>;

export const RUN_REQUESTS =
{
    GREET: createRunRequest('greet', { name: 'Jitar' }),
    GREET_WITH_UNTYPED_HEADERS: createRunRequest('greet', { name: 'Jitar' }, untypedHeaders),
    GREET_WITH_INVALID_VERSION: createRunRequest('greet', { name: 'Jitar' }, {}, 'invalid'),
    BOOLEAN: createRunRequest('boolean'),
    NUMBER: createRunRequest('number'),
    OBJECT: createRunRequest('object'),
    NULL: createRunRequest('null'),
    UNDEFINED: createRunRequest('undefined'),
    TEAPOT: createRunRequest('teapot'),
    MISSING_NAME: createRunRequest(''),
    PATH_TRAVERSAL: createRunRequest('../greet')
};
