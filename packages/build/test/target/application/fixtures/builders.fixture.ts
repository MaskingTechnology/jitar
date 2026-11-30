
import { FileManager } from '@jitar/sourcing';

import ProjectFileManager from '../../../../src/ProjectFileManager';
import ApplicationBuilder from '../../../../src/target/application/Builder';

import { logger } from '../../segment/fixtures';

import { fileSystem } from './fileSystem.fixture';
import { PATHS } from './paths.fixture';

// The application builder only writes to the target location
const fileManager = new FileManager(fileSystem, '', PATHS.TARGET);
const projectFileManager = new ProjectFileManager(fileManager, fileManager, fileManager, fileManager, []);

const generalBuilder = new ApplicationBuilder(projectFileManager, logger);

export const BUILDERS =
{
    GENERAL: generalBuilder
};
