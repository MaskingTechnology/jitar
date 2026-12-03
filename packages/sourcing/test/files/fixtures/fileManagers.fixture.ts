
import { FileManager } from '../../../src';

import { FILE_SYSTEMS } from './fileSystems.fixture';

const posixFileManager = new FileManager(FILE_SYSTEMS.POSIX, '.', '/jitar/base/location');
const windowsFileManager = new FileManager(FILE_SYSTEMS.WINDOWS, '.', 'C:/jitar/base/location');

export const FILE_MANAGERS =
{
    POSIX: posixFileManager,
    WINDOWS: windowsFileManager
};
