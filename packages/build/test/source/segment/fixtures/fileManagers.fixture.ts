
import { FileManager } from '@jitar/sourcing';

import TestFileSystem from '../../../fixtures/TestFileSystem';

import { PATHS } from './paths.fixture';
import { SEGMENT_CONTENTS } from './segmentFiles.fixture';

const sourceFileSystem = new TestFileSystem(PATHS.SOURCE, {}, PATHS.DIRECTORIES);
const segmentsFileSystem = new TestFileSystem(PATHS.SEGMENTS, SEGMENT_CONTENTS);

const sourceFileManager = new FileManager(sourceFileSystem, '', PATHS.SOURCE);
const segmentsFileManager = new FileManager(segmentsFileSystem, '', PATHS.SEGMENTS);

export const FILE_MANAGERS =
{
    SOURCE: sourceFileManager,
    SEGMENTS: segmentsFileManager
};
