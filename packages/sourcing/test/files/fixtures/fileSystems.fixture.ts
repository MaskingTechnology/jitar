
import TestFileSystem from './TestFileSystem';
import type { TestFileSystemConfiguration } from './TestFileSystem';

const files =
{
    'file1.txt': 'File 1',
    'aaa/file2.txt': 'File 2',
    'bbb/file3.txt': 'File 3',
    'config.json': '{}',
    'secret.txt': 'Secret'
};

const directories = ['aaa', 'bbb'];

const unreadable = ['secret.txt'];

const patterns =
{
    '**/*.txt': ['file1.txt', 'aaa/file2.txt', 'bbb/file3.txt'],
    '**/*.json': ['config.json'],
    'aaa/**/*': ['aaa/file2.txt'],
    '../**/*.txt': ['../outside.txt', 'file1.txt'] // Partly outside the root
};

const mimeTypes =
{
    '.txt': 'text/plain',
    '.json': 'application/json'
};

const posixConfiguration: TestFileSystemConfiguration = { root: '/jitar/base/location', files, directories, unreadable, patterns, mimeTypes };
const windowsConfiguration: TestFileSystemConfiguration = { root: 'C:/jitar/base/location', files, directories, unreadable, patterns, mimeTypes };

export const FILE_SYSTEMS =
{
    POSIX: new TestFileSystem(posixConfiguration),
    WINDOWS: new TestFileSystem(windowsConfiguration)
};
