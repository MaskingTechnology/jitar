
export const JITAR_URL = 'http://localhost:3000';

export const ENTRIES =
{
    PROCEDURE: 'greet.ts',
    TSX_PROCEDURE: 'render.ts',
    PREFIXED_FOLDER: 'report.ts', // The application folder starts with the name of the app folder
    EXTENSION_IN_FOLDER: 'convert.ts',
    UNSEGMENTED: 'welcome.ts', // Calls a server procedure
    CLIENT_PROCEDURE: 'order.ts', // Calls a client and a server procedure
    MIXED: 'stock.ts', // Calls a server procedure of a module that also has a procedure in the warehouse segment
    SHARED_MODULE: 'session.ts', // Uses a module that is also used by the middleware
    RUNTIME: 'runtime.ts', // Imports jitar itself
    NOT_COMPILED: 'forgotten.ts',
    IGNORED: 'format.ts' // Not compiled either
};

export const SEGMENTS =
{
    CLIENT: 'client',
    WAREHOUSE: 'warehouse',
    UNKNOWN: 'unknown'
};

export const MIDDLEWARE =
{
    REQUESTER: './requesterMiddleware',
    REQUESTER_WITH_EXTENSION: './requesterMiddleware.js',
    UNKNOWN: './unknownMiddleware'
};

export const CONFIGURATIONS =
{
    STRICT: './jitar.strict.json', // Ignores no modules
    ENVIRONMENT: './jitar.environment.json', // Gets the source folder from the environment
    UNKNOWN: './unknown.json'
};

export const ENVIRONMENT =
{
    FILE: './fixture.env',
    UNKNOWN_FILE: './unknown.env',
    VARIABLE: 'JITAR_FIXTURE_SOURCE'
};

export const PAGES =
{
    GREET: 'index.html',
    CONVERT: 'convert.html'
};

export const CODE =
{
    SERVER: 'SERVER_CODE',
    CLIENT: 'CLIENT_CODE',
    SETUP: 'SETUP_CODE',
    SHARED: 'SHARED_CODE',
    SESSION: 'SESSION_CODE',
    MIDDLEWARE: 'X-Requester',
    REMOTE_CALL: '__run(',
    CLIENT_IMPORT: 'jitar-bundle',
    CLIENT_START: '}).start()'
};
