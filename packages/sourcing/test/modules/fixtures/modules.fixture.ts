
import { pathToFileURL } from 'node:url';

// The resolver builds its URL with Node.js, so a POSIX root gets a drive letter on Windows.
const rootUrl = pathToFileURL('/jitar/base/location').href;

export const MODULES =
{
    INPUTS:
    {
        MODULE: 'module.js',
        NESTED_MODULE: 'nested/nested.js',
        ABSOLUTE_MODULE: '/module.js',
        FAULTY_MODULE: 'faulty.js',
        NON_EXISTING_MODULE: 'unknown.js',
        OUTSIDE_MODULE: '../module.js',
        ABSOLUTE_OUTSIDE_MODULE: '/../module.js',
        HASH_MODULE: 'hash#dir/module.js',
        QUESTION_MARK_MODULE: 'question?dir/module.js',
        PERCENT_MODULE: 'percent%25dir/module.js',
        SPACE_MODULE: 'space dir/module.js'
    },

    OUTPUTS:
    {
        MODULE_NAME: 'module',
        FAULTY_MODULE_ERROR: new Error('Faulty module'),
        MODULE_URL: `${rootUrl}/module.js`,
        NESTED_MODULE_URL: `${rootUrl}/nested/nested.js`,
        HASH_MODULE_URL: `${rootUrl}/hash%23dir/module.js`,
        QUESTION_MARK_MODULE_URL: `${rootUrl}/question%3Fdir/module.js`,
        PERCENT_MODULE_URL: `${rootUrl}/percent%2525dir/module.js`,
        SPACE_MODULE_URL: `${rootUrl}/space%20dir/module.js`,
        ABSOLUTE_OUTSIDE_MODULE: './../module.js', // The resolver makes absolute specifiers relative to the root
        REMOTE_ERROR_CAUSE: 'Remote module loading is not allowed'
    }
};
