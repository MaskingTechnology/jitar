
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { LOCATIONS } from '../../fixtures/locations.fixture';

// A real folder with glob characters in its name.
const globCharactersLocation = fileURLToPath(new URL('./glob[ch]{ars}/', import.meta.url));

export const PATHS =
{
    POSIX:
    {
        INPUTS:
        {
            ROOT: '.',
            RELATIVE_FILE: 'file1.txt',
            NESTED_FILE: 'aaa/file2.txt',
            ABSOLUTE_FILE: '/jitar/base/location/aaa/file2.txt',
            BACKSLASH_FILE: 'aaa\\file2.txt',
            OUTSIDE_FILE: '../test.txt',
            ABSOLUTE_OUTSIDE_FILE: '/jitar/other/test.txt',
            NON_EXISTING_FILE: 'unknown.txt',
            UNREADABLE_FILE: 'secret.txt',
            NEW_FILE: 'ccc/file4.txt',
            UNKNOWN_TYPE_FILE: 'file.test',
            DIRECTORY: 'aaa',
            TEXT_PATTERN: '**/*.txt',
            JSON_PATTERN: '**/*.json',
            AAA_PATTERN: 'aaa/**/*',
            BACKSLASH_PATTERN: 'aaa\\**\\*',
            UNKNOWN_PATTERN: '**/*.unknown',
            OUTSIDE_PATTERN: '../**/*.txt'
        },

        OUTPUTS:
        {
            ROOT: '/jitar/base/location',
            RELATIVE_FILE: '/jitar/base/location/file1.txt',
            NESTED_FILE: '/jitar/base/location/aaa/file2.txt',
            RELATIVE_NESTED_FILE: 'aaa/file2.txt',
            BACKSLASH_FILE: 'aaa/file2.txt',
            RELATIVE_FILE_CONTENT: Buffer.from('File 1'),
            NEW_FILE_CONTENT: 'File 4',
            TEXT_TYPE: 'text/plain',
            DEFAULT_TYPE: 'application/octet-stream',
            TEXT_FILES: ['/jitar/base/location/file1.txt', '/jitar/base/location/aaa/file2.txt', '/jitar/base/location/bbb/file3.txt'],
            TEXT_FILES_WITHOUT_AAA: ['/jitar/base/location/file1.txt', '/jitar/base/location/bbb/file3.txt'],
            AAA_FILES: ['/jitar/base/location/aaa/file2.txt'],
            INSIDE_FILES: ['/jitar/base/location/file1.txt']
        }
    },

    WINDOWS:
    {
        INPUTS:
        {
            ABSOLUTE_FILE: 'C:\\jitar\\base\\location\\test.pdf',
            OTHER_DRIVE_FILE: 'D:\\jitar\\base\\location\\test.pdf'
        },

        OUTPUTS:
        {
            ABSOLUTE_FILE: 'C:/jitar/base/location/test.pdf',
            RELATIVE_FILE: 'test.pdf'
        }
    },

    LOCAL:
    {
        INPUTS:
        {
            EXISTING_FILE: path.join(LOCATIONS.APPLICATION, 'data.txt'),
            NON_EXISTING_FILE: path.join(LOCATIONS.APPLICATION, 'unknown.txt'),
            DIRECTORY: path.join(LOCATIONS.APPLICATION, 'nested'),
            TEXT_FILE: 'data.txt',
            APPLICATION: LOCATIONS.APPLICATION,
            ALL_PATTERN: '**/*',
            GLOB_CHARACTERS_LOCATION: globCharactersLocation,
            UNKNOWN_TYPE_FILE: 'file.unknown',
            BACKSLASH_LOCATION: 'C:\\jitar\\base\\location'
        },

        OUTPUTS:
        {
            TEXT_TYPE: 'text/plain',
            BACKSLASH_LOCATION: 'C:/jitar/base/location',
            ALL_FILES: [
                path.join(LOCATIONS.APPLICATION, 'data.txt'),
                path.join(LOCATIONS.APPLICATION, 'faulty.js'),
                path.join(LOCATIONS.APPLICATION, 'module.js'),
                path.join(LOCATIONS.APPLICATION, 'nested', 'nested.js')
            ],
            GLOB_CHARACTERS_FILES: [path.join(globCharactersLocation, 'data.txt')]
        }
    },

    REMOTE:
    {
        INPUTS:
        {
            LOCATION: 'http://remote.example.com',
            FILE: 'file.txt',
            OTHER_FILE: 'other.txt',
            ABSOLUTE_FILE: '/file.txt',
            PATTERN: '**/*.txt',
            CONTENT: 'content',
            EMPTY: '',
            BLANK: ' '
        },

        OUTPUTS:
        {
            JOINED_FILE: 'http://remote.example.com/file.txt'
        }
    }
};
