
import { describe, expect, it } from 'vitest';

import States from '../../src/common/definitions/States';
import RemoteWorker from '../../src/worker/RemoteWorker';

import { REMOTE_BUILDERS, REMOTE_WORKER_BUILDERS, VALUES } from './fixtures';

describe('worker/RemoteWorkerBuilder', () =>
{
    describe('.build(url, procedures, trustKey?)', () =>
    {
        it('should build a remote worker with a remote for the url', async () =>
        {
            const worker = REMOTE_WORKER_BUILDERS.GENERAL.build(VALUES.URL, ['first', 'second'], VALUES.TRUST_KEY);

            await worker.start();

            expect(worker).toBeInstanceOf(RemoteWorker);
            expect(worker.url).toBe(VALUES.URL);
            expect(worker.trustKey).toBe(VALUES.TRUST_KEY);
            expect(worker.getProcedureNames()).toEqual(['first', 'second']);
            expect(REMOTE_BUILDERS.GENERAL.lastRemote?.connected).toBeTruthy();
        });

        it('should build a remote worker without a trust key', () =>
        {
            const worker = REMOTE_WORKER_BUILDERS.GENERAL.build(VALUES.URL, []);

            expect(worker.trustKey).toBeUndefined();
        });

        it('should build a remote worker with the configured thresholds', async () =>
        {
            const worker = REMOTE_WORKER_BUILDERS.EXPIRING.build(VALUES.URL, ['first']);

            const state = await worker.updateState();

            expect(state).toBe(States.STOPPED);
        });
    });
});
