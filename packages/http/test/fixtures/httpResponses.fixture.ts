
import { VALUES } from './values.fixture';

const { DEFAULT, UNHEALTHY, FAILING, INVALID_WORKER_ID, NON_JSON_WORKER_ID, EMPTY_BODY_WORKER_ID, MALFORMED_JSON_WORKER_ID } = VALUES.REMOTE_URLS;

const JSON_HEADERS = { 'Content-Type': 'application/json' };
const TEXT_HEADERS = { 'Content-Type': 'text/plain' };

// The test client returns a clone of these responses, because a response body can only be read once
const HTTP_RESPONSES: Record<string, Response> =
{
    [`${DEFAULT}/${VALUES.FILENAMES.WITH_CONTENT_TYPE}`]: new Response('<html></html>', { status: 200, headers: { 'Content-Type': VALUES.CONTENT_TYPES.HTML } }),
    [`${DEFAULT}/${VALUES.FILENAMES.WITHOUT_CONTENT_TYPE}`]: new Response(new ArrayBuffer(64), { status: 200 }),
    [`${DEFAULT}/${VALUES.FILENAMES.SPECIAL_CHARACTERS_ENCODED}`]: new Response('special', { status: 200, headers: TEXT_HEADERS }),

    [`${DEFAULT}/health/status`]: new Response('true', { status: 200, headers: TEXT_HEADERS }),
    [`${UNHEALTHY}/health/status`]: new Response('false', { status: 200, headers: TEXT_HEADERS }),
    [`${FAILING}/health/status`]: new Response(VALUES.MESSAGES.SERVER_ERROR, { status: 500, headers: TEXT_HEADERS }),
    [`${DEFAULT}/health`]: new Response('{ "database": true, "filestore": false }', { status: 200, headers: JSON_HEADERS }),
    [`${FAILING}/health`]: new Response(VALUES.MESSAGES.SERVER_ERROR, { status: 500, headers: TEXT_HEADERS }),

    [`${DEFAULT}/workers`]: new Response(`{ "id": "${VALUES.WORKER.ID}" }`, { status: 200, headers: JSON_HEADERS }),
    [`${INVALID_WORKER_ID}/workers`]: new Response('{ "id": null }', { status: 200, headers: JSON_HEADERS }),
    [`${NON_JSON_WORKER_ID}/workers`]: new Response(VALUES.WORKER.ID, { status: 200, headers: TEXT_HEADERS }),
    [`${EMPTY_BODY_WORKER_ID}/workers`]: new Response(null, { status: 200 }),
    [`${MALFORMED_JSON_WORKER_ID}/workers`]: new Response('{ "id": ', { status: 200, headers: JSON_HEADERS }),
    [`${DEFAULT}/workers/${VALUES.WORKER.ID}/report`]: new Response(null, { status: 200 }),
    [`${DEFAULT}/workers/${VALUES.WORKER.ID}`]: new Response(null, { status: 200 }),
    [`${DEFAULT}/workers/${VALUES.WORKER.SPECIAL_CHARACTERS_ID_ENCODED}/report`]: new Response(null, { status: 200 }),
    [`${DEFAULT}/workers/${VALUES.WORKER.SPECIAL_CHARACTERS_ID_ENCODED}`]: new Response(null, { status: 200 }),

    [`${DEFAULT}/rpc/text`]: new Response('Hello, John!', { status: 200, headers: TEXT_HEADERS }),
    [`${DEFAULT}/rpc/json`]: new Response('{ "name": "John" }', { status: 200, headers: JSON_HEADERS }),
    [`${DEFAULT}/rpc/boolean`]: new Response('true', { status: 200, headers: { 'Content-Type': 'text/plain', 'x-jitar-content-type': 'application/boolean' } }),
    [`${DEFAULT}/rpc/number`]: new Response('42', { status: 200, headers: { 'Content-Type': 'text/plain', 'x-jitar-content-type': 'application/number' } }),
    [`${DEFAULT}/rpc/null`]: new Response('', { status: 200, headers: { 'Content-Type': 'text/plain', 'x-jitar-content-type': 'application/null' } }),
    [`${DEFAULT}/rpc/undefined`]: new Response('', { status: 200, headers: { 'Content-Type': 'text/plain', 'x-jitar-content-type': 'application/undefined' } }),
    [`${DEFAULT}/rpc/jitarContentType`]: new Response('{ "name": "John" }', { status: 200, headers: { 'Content-Type': 'text/plain', 'x-jitar-content-type': 'application/json' } }),
    [`${DEFAULT}/rpc/redirect`]: new Response(null, { status: 302, headers: { 'Location': VALUES.REDIRECT_LOCATION } }),
    [`${DEFAULT}/rpc/badRequest`]: new Response(VALUES.MESSAGES.BAD_REQUEST, { status: 400, headers: TEXT_HEADERS }),
    [`${DEFAULT}/rpc/${VALUES.FQNS.SPECIAL_CHARACTERS_ENCODED}`]: new Response('special', { status: 200, headers: TEXT_HEADERS })
};

const NOT_FOUND = new Response(VALUES.MESSAGES.NOT_FOUND, { status: 404, headers: TEXT_HEADERS });

export { HTTP_RESPONSES, NOT_FOUND };
