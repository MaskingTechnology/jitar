
import UnknownWorker from '../../../../src/gateway/errors/UnknownWorker';

export const ERRORS =
{
    UNKNOWN_WORKER: new UnknownWorker('unknown-id'),
    UNKNOWN_WORKER_ID: 'unknown-id',
    UNKNOWN_WORKER_MESSAGE: "Unknown worker id 'unknown-id'"
};
