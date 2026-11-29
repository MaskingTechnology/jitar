
import Builder from '../../../../src/target/module/Builder';

import { fileManager } from './fileManager.fixture';

const generalBuilder = new Builder(fileManager);

export const BUILDERS =
{
    GENERAL: generalBuilder
};
