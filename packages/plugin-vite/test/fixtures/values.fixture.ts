
export const ENTRIES =
{
    PROCEDURE: 'greet.ts',
    TSX_PROCEDURE: 'render.ts',
    PREFIXED_FOLDER: 'report.ts', // The application folder starts with the name of the app folder
    EXTENSION_IN_FOLDER: 'convert.ts',
    UNSEGMENTED: 'welcome.ts', // Calls a server procedure
    CLIENT_PROCEDURE: 'order.ts', // Calls a client and a server procedure
    MIXED: 'stock.ts', // Calls a server procedure of a module that also has a procedure in the warehouse segment
    NOT_COMPILED: 'forgotten.ts',
    IGNORED: 'format.ts' // Not compiled either
};

export const SEGMENTS =
{
    CLIENT: 'client',
    WAREHOUSE: 'warehouse'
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
    REMOTE_CALL: '__run(',
    CLIENT_IMPORT: 'jitar-bundle',
    CLIENT_START: '}).start()'
};
