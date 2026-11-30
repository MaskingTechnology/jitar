
export const PATHS =
{
    // Segments that are not navigational, because they contain whitespace
    WHITESPACE: 'domain/ a/ .. /account.js',

    // Goes above the root of the application
    ABOVE_ROOT: '../shared/utils.js',
    FAR_ABOVE_ROOT: 'domain/../../../shared/utils.js',

    MODULE: 'domain/account.js',
    MODULE_PATH: 'domain',

    // Directory that is named like a module
    DIRECTORY_MODULE: 'domain/account.js',

    // Has no .js extension
    TYPESCRIPT_MODULE: 'domain/account.ts',
    EXTENSIONLESS_MODULE: 'domain/account'
};
