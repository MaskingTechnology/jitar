
import { FileManager } from '@jitar/sourcing';

import ModuleReader from '../../../../src/source/module/Reader';

import TestFileSystem from '../../../fixtures/TestFileSystem';

import { MODULE_CONTENTS } from './moduleFiles.fixture';
import { PATHS } from './paths.fixture';

// The reader gets its own file system with module files, so the location rewriter tests stay unaffected
const fileSystem = new TestFileSystem(PATHS.ROOT, MODULE_CONTENTS, PATHS.DIRECTORIES);
const fileManager = new FileManager(fileSystem, '', PATHS.ROOT);

const generalReader = new ModuleReader(fileManager);

export const MODULE_READERS =
{
    GENERAL: generalReader
};
