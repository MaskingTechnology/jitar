
import ProjectFileManager from '../../../../src/ProjectFileManager';
import ApplicationBuilder from '../../../../src/target/application/Builder';

import { logger } from '../../../fixtures/logger.fixture';
import { targetFileManager } from '../../../fixtures/target.fixture';

// The application builder only writes to the target location
const projectFileManager = new ProjectFileManager(targetFileManager, targetFileManager, targetFileManager, targetFileManager, []);

const generalBuilder = new ApplicationBuilder(projectFileManager, logger);

export const BUILDERS =
{
    GENERAL: generalBuilder
};
