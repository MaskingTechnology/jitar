
import { SegmentProcedure } from '../../../../../src/source/segment';

import { IMPLEMENTATIONS } from './implementations.fixture';

export const PROCEDURES =
{
    BALANCE: new SegmentProcedure('domain/getBalance', [IMPLEMENTATIONS.BALANCE]),
    BALANCE_COPY: new SegmentProcedure('domain/getBalance', [IMPLEMENTATIONS.BALANCE_COPY]),

    // Contain the same versions, in a different order
    BALANCE_VERSIONS: new SegmentProcedure('domain/getBalance', [IMPLEMENTATIONS.BALANCE, IMPLEMENTATIONS.BALANCE_OTHER_VERSION]),
    BALANCE_VERSIONS_REVERSED: new SegmentProcedure('domain/getBalance', [IMPLEMENTATIONS.BALANCE_OTHER_VERSION, IMPLEMENTATIONS.BALANCE_COPY]),

    // Differ from the balance procedure
    OTHER_FQN: new SegmentProcedure('domain/balance', [IMPLEMENTATIONS.BALANCE_OTHER_FQN]),
    OTHER_IMPLEMENTATION: new SegmentProcedure('domain/getBalance', [IMPLEMENTATIONS.BALANCE_OTHER_MODEL])
};
