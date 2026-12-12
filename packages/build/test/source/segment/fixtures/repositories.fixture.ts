
import { ModuleRepository } from '../../../../src/source/module';

import { MODULES } from './modules.fixture';

const generalRepository = new ModuleRepository(Object.values(MODULES));

export const REPOSITORIES =
{
    GENERAL: generalRepository
};
