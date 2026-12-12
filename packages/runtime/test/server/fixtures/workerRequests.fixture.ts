
import type AddWorkerRequest from '../../../src/server/types/AddWorkerRequest';
import type RemoveWorkerRequest from '../../../src/server/types/RemoveWorkerRequest';
import type ReportWorkerRequest from '../../../src/server/types/ReportWorkerRequest';

import { VALUES } from '../../fixtures';

const url = VALUES.WORKER_URL;
const procedureNames = ['remote'];

export const ADD_WORKER_REQUESTS: Record<string, AddWorkerRequest> =
{
    GENERAL: { url, procedureNames },
    TRUSTED: { url, procedureNames, trustKey: VALUES.TRUST_KEY },
    UNTRUSTED: { url, procedureNames, trustKey: 'invalid' }
};

// Requests for a known worker are created in the tests, because the id is assigned when the worker is added
export const REPORT_WORKER_REQUESTS: Record<string, ReportWorkerRequest> =
{
    UNKNOWN: { id: 'unknown', state: 'available' },
    INVALID_STATE: { id: 'unknown', state: 'invalid' }
};

export const REMOVE_WORKER_REQUESTS: Record<string, RemoveWorkerRequest> =
{
    UNKNOWN: { id: 'unknown' },
    UNTRUSTED: { id: 'unknown', trustKey: 'invalid' }
};
