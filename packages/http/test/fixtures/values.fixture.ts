
export const VALUES =
{
    REMOTE_URLS:
    {
        DEFAULT: 'https://default.remote',
        UNHEALTHY: 'https://unhealthy.remote',
        FAILING: 'https://failing.remote',
        INVALID_WORKER_ID: 'https://invalid.worker.id.remote',
        NON_JSON_WORKER_ID: 'https://non.json.worker.id.remote',
        EMPTY_BODY_WORKER_ID: 'https://empty.body.worker.id.remote',
        MALFORMED_JSON_WORKER_ID: 'https://malformed.json.worker.id.remote',
        NON_BOOLEAN_HEALTH: 'https://non.boolean.health.remote',
        NON_OBJECT_HEALTH: 'https://non.object.health.remote',
        MALFORMED_JSON_HEALTH: 'https://malformed.json.health.remote'
    },

    FILENAMES:
    {
        WITH_CONTENT_TYPE: 'index.html',
        WITHOUT_CONTENT_TYPE: 'index.bin',
        WITH_CHARSET: 'page.html',
        INVALID_CONTENT_TYPE: 'invalid.txt',
        NON_EXISTING: 'missing.txt',
        SPECIAL_CHARACTERS: 'assets/my file#1?100%.txt',
        SPECIAL_CHARACTERS_ENCODED: 'assets/my%20file%231%3F100%25.txt',
        CACHED: 'cached.html'
    },

    CONTENT_TYPES:
    {
        HTML: 'text/html',
        HTML_WITH_CHARSET: 'text/html; charset=utf-8',
        INVALID: 'not a media type',
        STREAM: 'application/octet-stream'
    },

    WORKER:
    {
        URL: 'https://worker.remote',
        ID: '1',
        STATE: 'available' as const,
        PROCEDURE_NAMES: ['greet'],
        TRUST_KEY: 'trust-key',
        SPECIAL_CHARACTERS_ID: 'id/1#2',
        SPECIAL_CHARACTERS_ID_ENCODED: 'id%2F1%232'
    },

    FQNS:
    {
        SPECIAL_CHARACTERS: 'domain/my procedure#1?100%',
        SPECIAL_CHARACTERS_ENCODED: 'domain/my%20procedure%231%3F100%25'
    },

    MESSAGES:
    {
        NOT_FOUND: 'Not found',
        SERVER_ERROR: 'Health check failed',
        INTERNAL_SERVER_ERROR: 'Internal Server Error', // The http server never sends the message of an unexpected error
        BAD_REQUEST_STATUS: 'Bad Request',
        INVALID_PATH: "Invalid path '%'",
        INVALID_WORKER_URL: "Invalid worker request\n => Field 'url' is not a valid URL",
        START_FAILED: 'Start failed',
        STOP_FAILED: 'Stop failed',
        BAD_REQUEST: 'Unknown parameter "name"'
    },

    REDIRECT_LOCATION: 'https://other.remote',

    CACHE_CONTROL: 'max-age=60',
    FILE_CACHE_CONTROL: 'max-age=3600',
    RPC_CACHE_CONTROL: 'private, max-age=10',
    SECURITY_POLICY: "default-src 'self'",
    INFRA_SECURITY_POLICY: "default-src 'none'; frame-ancestors 'none'",

    // The hop-by-hop headers that fetch can send; it adds transfer-encoding itself for a stream body
    HOP_BY_HOP_HEADERS:
    {
        'te': 'trailers',
        'trailer': 'x-checksum',
        'proxy-connection': 'keep-alive'
    },

    // The headers of a peer response that describe the message, not the result
    TRANSPORT_HEADERS:
    {
        'connection': 'keep-alive',
        'keep-alive': 'timeout=5',
        'content-length': '18',
        'content-encoding': 'identity',
        'content-type': 'text/plain',
        'x-jitar-content-type': 'application/json',
        'cache-control': 'no-store'
    },

    // The message headers a procedure can set, in mixed case; the guard compares them case-insensitively
    MESSAGE_HEADERS:
    {
        'Content-Encoding': 'gzip',
        'Transfer-Encoding': 'chunked',
        'Keep-Alive': 'timeout=1',
        'Cache-Control': 'no-store'
    },

    // A configured header value Node.js refuses
    INVALID_CACHE_CONTROL: 'max-age=60\nx-injected: true',

    // The jitar content type set by the application, followed by a header value Node.js refuses
    INVALID_HEADERS:
    {
        'x-jitar-content-type': 'application/json',
        'x-invalid': 'line\nbreak'
    },

    // Every server gets its own port, so they can run side by side.
    // The ports stay below 32768, out of the ephemeral ranges of Linux (32768-60999), macOS and Windows (49152-65535):
    // the system can hand a port in that range to any outgoing connection, which makes the listen fail with EADDRINUSE
    PORTS:
    {
        DEFAULT: '19601',
        UNPROXIED: '19602',
        STARTABLE: '19603',
        STOPPABLE: '19604',
        FAILING_START: '19605',
        FAILING_STOP: '19606',
        SLOW_START: '19607',
        CONCURRENT_START: '19608',
        SLOW_FAILING_START: '19609',
        CACHE_CONTROLLED: '19610',
        RESTARTED: '19611',
        STARTED_WHILE_STOPPING: '19612',
        CONCURRENT_STOP: '19613'
    },

    SERVER_URLS:
    {
        DEFAULT: 'http://127.0.0.1:19601',
        UNPROXIED: 'http://127.0.0.1:19602',
        STARTABLE: 'http://127.0.0.1:19603',
        STOPPABLE: 'http://127.0.0.1:19604',
        FAILING_START: 'http://127.0.0.1:19605',
        FAILING_STOP: 'http://127.0.0.1:19606',
        SLOW_START: 'http://127.0.0.1:19607',
        CONCURRENT_START: 'http://127.0.0.1:19608',
        SLOW_FAILING_START: 'http://127.0.0.1:19609',
        CACHE_CONTROLLED: 'http://127.0.0.1:19610',
        RESTARTED: 'http://127.0.0.1:19611',
        STARTED_WHILE_STOPPING: 'http://127.0.0.1:19612',
        CONCURRENT_STOP: 'http://127.0.0.1:19613'
    },

    BODY_LIMIT: 100, // bytes

    START_DELAY: 50, // milliseconds

    FAILING_WORKER:
    {
        URL: 'https://failing.worker.remote',
        ID: 'failing'
    }
};
