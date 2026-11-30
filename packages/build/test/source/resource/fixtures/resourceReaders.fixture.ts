
import ResourceReader from '../../../../src/source/resource/Reader';

import { FILE_MANAGERS } from './fileManagers.fixture';

const generalReader = new ResourceReader(FILE_MANAGERS.RESOURCES, FILE_MANAGERS.SOURCE);

export const RESOURCE_READERS =
{
    GENERAL: generalReader
};
