
import { SegmentModule } from '../../../../../src/source/segment';

import { FILENAMES } from './filenames.fixture';

export const MODULES =
{
    ACCOUNT: new SegmentModule(FILENAMES.ACCOUNT, 'domain', {}, true),
    REPORTING_INDEX: new SegmentModule(FILENAMES.REPORTING_INDEX, 'domain/reporting', {}, true),
    ROOT: new SegmentModule('greeting.js', '', {}, true),

    // Has a filename that ends with index.js, but is not an index module
    REINDEX: new SegmentModule('shop/reindex.js', 'shop', {}, true)
};
