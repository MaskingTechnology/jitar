
import { FileManager } from '@jitar/sourcing';

import { ConfigurationReader } from '../../../src/utils';

import TestFileSystem from '../../fixtures/TestFileSystem';
import { PATHS } from '../../fixtures/paths.fixture';

import { FILES } from './files.fixture';

const fileSystem = new TestFileSystem(PATHS.ROOT, Object.values(FILES));
const fileManager = new FileManager(fileSystem, PATHS.ROOT);

export const configurationReader = new ConfigurationReader(fileManager);
