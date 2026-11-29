
import { FileManager } from '@jitar/sourcing';

import { fileSystem } from './fileSystem.fixture';
import { PATHS } from './paths.fixture';

export const fileManager = new FileManager(fileSystem, '', PATHS.TARGET);
