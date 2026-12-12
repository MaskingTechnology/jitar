
import Builder from '../../../../src/target/module/Builder';

import { targetFileManager } from '../../../fixtures/target.fixture';

const generalBuilder = new Builder(targetFileManager);

export const BUILDERS =
{
    GENERAL: generalBuilder
};
