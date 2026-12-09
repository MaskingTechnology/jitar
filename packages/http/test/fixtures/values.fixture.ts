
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
        MALFORMED_JSON_WORKER_ID: 'https://malformed.json.worker.id.remote'
    },

    FILENAMES:
    {
        WITH_CONTENT_TYPE: 'index.html',
        WITHOUT_CONTENT_TYPE: 'index.bin',
        NON_EXISTING: 'missing.txt',
        SPECIAL_CHARACTERS: 'assets/my file#1?100%.txt',
        SPECIAL_CHARACTERS_ENCODED: 'assets/my%20file%231%3F100%25.txt'
    },

    CONTENT_TYPES:
    {
        HTML: 'text/html',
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

    // The hop-by-hop headers that fetch can send; it adds transfer-encoding itself for a stream body
    HOP_BY_HOP_HEADERS:
    {
        'te': 'trailers',
        'trailer': 'x-checksum',
        'proxy-connection': 'keep-alive'
    },

    // Every server gets its own port, so they can run side by side
    PORTS:
    {
        DEFAULT: '38601',
        UNPROXIED: '38602',
        STARTABLE: '38603',
        STOPPABLE: '38604',
        FAILING_START: '38605',
        FAILING_STOP: '38606',
        SLOW_START: '38607',
        CONCURRENT_START: '38608',
        SLOW_FAILING_START: '38609'
    },

    SERVER_URLS:
    {
        DEFAULT: 'http://127.0.0.1:38601',
        UNPROXIED: 'http://127.0.0.1:38602',
        STARTABLE: 'http://127.0.0.1:38603',
        STOPPABLE: 'http://127.0.0.1:38604',
        FAILING_START: 'http://127.0.0.1:38605',
        FAILING_STOP: 'http://127.0.0.1:38606',
        SLOW_START: 'http://127.0.0.1:38607',
        CONCURRENT_START: 'http://127.0.0.1:38608',
        SLOW_FAILING_START: 'http://127.0.0.1:38609'
    },

    BODY_LIMIT: 100, // bytes

    START_DELAY: 50, // milliseconds

    FAILING_WORKER:
    {
        URL: 'https://failing.worker.remote',
        ID: 'failing'
    }
};
