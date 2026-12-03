
import { LOCATIONS } from '../../fixtures/locations.fixture';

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
        FAULTY_MODULE_URL: new URL('faulty.js', LOCATIONS.APPLICATION_URL).href,
        FAULTY_MODULE_ERROR: new Error('Faulty module'),
        NON_EXISTING_MODULE_URL: new URL('unknown.js', LOCATIONS.APPLICATION_URL).href,
        MODULE_URL: 'file:///jitar/base/location/module.js',
        NESTED_MODULE_URL: 'file:///jitar/base/location/nested/nested.js',
        HASH_MODULE_URL: 'file:///jitar/base/location/hash%23dir/module.js',
        QUESTION_MARK_MODULE_URL: 'file:///jitar/base/location/question%3Fdir/module.js',
        PERCENT_MODULE_URL: 'file:///jitar/base/location/percent%2525dir/module.js',
        SPACE_MODULE_URL: 'file:///jitar/base/location/space%20dir/module.js',
        ABSOLUTE_OUTSIDE_MODULE: './../module.js', // The locator makes absolute specifiers relative to the root
        REMOTE_ERROR_CAUSE: 'Remote module loading is not allowed'
    }
};
