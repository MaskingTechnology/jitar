
import { FileManager } from '@jitar/sourcing';

import TestFileSystem from '../../../fixtures/TestFileSystem';

import { PATHS } from './paths.fixture';
import { RESOURCE_CONTENTS } from './resourceFiles.fixture';

const sourceFileSystem = new TestFileSystem(PATHS.SOURCE, {}, PATHS.DIRECTORIES);
const resourcesFileSystem = new TestFileSystem(PATHS.RESOURCES, RESOURCE_CONTENTS);

const sourceFileManager = new FileManager(sourceFileSystem, '', PATHS.SOURCE);
const resourcesFileManager = new FileManager(resourcesFileSystem, '', PATHS.RESOURCES);

export const FILE_MANAGERS =
{
    SOURCE: sourceFileManager,
    RESOURCES: resourcesFileManager
};
