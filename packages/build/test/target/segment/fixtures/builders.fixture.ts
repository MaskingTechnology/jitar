
import Builder from '../../../../src/target/segment/Builder';

import { logger } from '../../../fixtures/logger.fixture';
import { targetFileManager } from '../../../fixtures/target.fixture';

const generalBuilder = new Builder(targetFileManager, logger);

export const BUILDERS =
{
    GENERAL: generalBuilder
};
