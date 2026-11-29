
import SegmentReader from '../../../../src/source/segment/Reader';

import { FILE_MANAGERS } from './fileManagers.fixture';
import { REPOSITORIES } from './repositories.fixture';

const generalReader = new SegmentReader(FILE_MANAGERS.SEGMENTS, FILE_MANAGERS.SOURCE, REPOSITORIES.GENERAL);

export const SEGMENT_READERS =
{
    GENERAL: generalReader
};
