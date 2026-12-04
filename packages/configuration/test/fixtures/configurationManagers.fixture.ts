
import { FileManager } from '@jitar/sourcing';

import ConfigurationManager from '../../src/ConfigurationManager';

import TestFileSystem from './TestFileSystem';

import { FILES } from './files.fixture';
import { PATHS } from './paths.fixture';

const fileSystem = new TestFileSystem(PATHS.ROOT, Object.values(FILES));
const fileManager = new FileManager(fileSystem, PATHS.ROOT);

export const configurationManager = new ConfigurationManager(fileManager);
