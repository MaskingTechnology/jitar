
import { SegmentImplementation } from '../../../../../src/source/segment';

import { MODELS } from './models.fixture';

export const IMPLEMENTATIONS =
{
    BALANCE: new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', MODELS.GET_BALANCE),

    // Same implementation, as registered in another segment (with another id)
    BALANCE_COPY: new SegmentImplementation('$2', 'getBalance', 'domain/getBalance', 'public', '0.0.0', MODELS.GET_BALANCE),

    // The balance implementation with a single difference
    BALANCE_OTHER_FQN: new SegmentImplementation('$1', 'getBalance', 'domain/balance', 'public', '0.0.0', MODELS.GET_BALANCE),
    BALANCE_OTHER_VERSION: new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '1.0.0', MODELS.GET_BALANCE),
    BALANCE_OTHER_ACCESS: new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'private', '0.0.0', MODELS.GET_BALANCE),
    BALANCE_OTHER_MODEL: new SegmentImplementation('$1', 'getHistory', 'domain/getBalance', 'public', '0.0.0', MODELS.GET_HISTORY)
};
