
import { FileManager } from '@jitar/sourcing';

import TestFileSystem from '../../../fixtures/TestFileSystem';

import { PATHS } from './paths.fixture';

const fileSystem = new TestFileSystem(PATHS.ROOT, {}, PATHS.DIRECTORIES);

export const fileManager = new FileManager(fileSystem, '', PATHS.ROOT);
