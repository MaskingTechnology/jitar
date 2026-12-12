
import UnknownWorker from '../../../../src/gateway/errors/UnknownWorker';

import { VALUES } from '../../../fixtures';

export const ERRORS =
{
    UNKNOWN_WORKER: new UnknownWorker(VALUES.UNKNOWN_WORKER_ID),
    UNKNOWN_WORKER_MESSAGE: "Unknown worker id 'unknown id'"
};
