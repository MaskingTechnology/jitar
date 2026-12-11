
import type { ServerResponse } from '@jitar/runtime';

import { VALUES } from './values.fixture';

function createResponse(result: unknown, contentType: string, headers: Record<string, string> = {}): ServerResponse
{
    return { result, contentType, headers, status: 200 };
}

export const SERVER_RESPONSES =
{
    HEALTH: createResponse({ database: true, filestore: false }, 'application/json'),
    HEALTHY: createResponse(true, 'application/boolean'),
    FILE: createResponse('<html></html>', VALUES.CONTENT_TYPES.HTML),
    CACHED_FILE: createResponse('<html></html>', VALUES.CONTENT_TYPES.HTML, { 'Cache-Control': VALUES.CACHE_CONTROL }),
    WORKER_ADDED: createResponse({ id: VALUES.WORKER.ID }, 'application/json'),
    SUCCESS: createResponse(undefined, 'application/undefined'),

    // Selected by the fqn of the run request
    RUN: {
        text: createResponse('Hello, John!', 'text/plain'),
        json: createResponse({ name: 'John' }, 'application/json'),
        boolean: createResponse(true, 'application/boolean'),
        number: createResponse(42, 'application/number'),
        null: createResponse(null, 'application/null'),
        undefined: createResponse(undefined, 'application/undefined'),
        redirect: createResponse(undefined, 'application/undefined', { location: VALUES.REDIRECT_LOCATION }),
        cached: createResponse('Hello, John!', 'text/plain', { 'Cache-Control': VALUES.CACHE_CONTROL }),
        secured: createResponse('Hello, John!', 'text/plain', { 'Content-Security-Policy': VALUES.SECURITY_POLICY }),
        retyped: createResponse('Hello, John!', 'text/plain', { 'Content-Type': VALUES.CONTENT_TYPES.HTML }),
        messageHeaders: createResponse('Hello, John!', 'text/plain', VALUES.MESSAGE_HEADERS)
    } as Record<string, ServerResponse>
};
