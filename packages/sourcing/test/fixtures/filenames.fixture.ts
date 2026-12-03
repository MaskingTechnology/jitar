
export const FILENAMES =
{
    INPUTS:
    {
        TEXT_PATTERN: '**/*.txt',
        JSON_PATTERN: '**/*.json',
        JS_PATTERN: '**/*.js',
        UNKNOWN_PATTERN: '**/*.unknown',
        EXISTING_FILE: 'file1.txt',
        NON_EXISTING_FILE: 'unknown.txt',
        MODULE: 'module.js',
        FAULTY_MODULE: 'faulty.js',
        NESTED_LOCATION: 'nested',
        OUTSIDE_LOCATION: '../',
        REMOTE_LOCATION: 'nested'
    },

    OUTPUTS:
    {
        TEXT_FILES: ['file1.txt', 'aaa/file2.txt', 'bbb/file3.txt'],
        TEXT_AND_JSON_FILES: ['file1.txt', 'aaa/file2.txt', 'bbb/file3.txt', 'config.json'],
        EXISTING_FILE_TYPE: 'text/plain',
        EXISTING_FILE_CONTENT: Buffer.from('File 1'),
        MODULE_NAME: 'module',
        NESTED_JS_FILES: ['nested.js']
    }
};
