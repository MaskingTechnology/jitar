
import Builder from '../../../../src/target/segment/Builder';

import { fileManager } from './fileManager.fixture';
import { logger } from './logger.fixture';

const generalBuilder = new Builder(fileManager, logger);

export const BUILDERS =
{
    GENERAL: generalBuilder
};
