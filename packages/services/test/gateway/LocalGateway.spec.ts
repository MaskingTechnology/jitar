
import { describe, expect, it } from 'vitest';

import States from '../../src/common/definitions/States';
import InvalidTrustKey from '../../src/gateway/errors/InvalidTrustKey';
import UnknownWorker from '../../src/gateway/errors/UnknownWorker';

import { LOCAL_GATEWAYS, REMOTE_WORKERS, VALUES } from './fixtures';

const publicGateway = LOCAL_GATEWAYS.PUBLIC;
const protectedGateway = LOCAL_GATEWAYS.PROTECTED;

const emptyWorker = REMOTE_WORKERS.EMPTY;
const trustedWorker = REMOTE_WORKERS.TRUSTED;
const untrustedWorker = REMOTE_WORKERS.UNTRUSTED;

describe('gateway/LocalGateway', () =>
{
    describe('.addWorker(worker, trustKey?)', () =>
    {
        it('should add a worker without a trust key to a public gateway', async () =>
        {
            const promise = publicGateway.addWorker(emptyWorker);

            await expect(promise).resolves.toBeDefined();
        });

        it('should add a worker with a valid trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.addWorker(trustedWorker);

            await expect(promise).resolves.toBeDefined();
        });

        it('should not add a worker with an invalid trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.addWorker(untrustedWorker);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });

        it('should not add a worker with a missing trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.addWorker(emptyWorker);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });
    });

    describe('.reportWorker(id, state, trustKey?)', () =>
    {
        it('should report a worker with a valid trust key to a protected gateway', async () =>
        {
            const id = await protectedGateway.addWorker(REMOTE_WORKERS.REPORTING);

            const promise = protectedGateway.reportWorker(id, States.UNAVAILABLE, VALUES.VALID_TRUST_KEY);

            await expect(promise).resolves.toBeUndefined();
            expect(REMOTE_WORKERS.REPORTING.state).toBe(States.UNAVAILABLE);
        });

        it('should not report a worker with an invalid trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.reportWorker(VALUES.UNKNOWN_WORKER_ID, States.AVAILABLE, VALUES.INVALID_TRUST_KEY);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });

        it('should not report a worker with a missing trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.reportWorker(VALUES.UNKNOWN_WORKER_ID, States.AVAILABLE);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });
    });

    describe('.removeWorker(id, trustKey?)', () =>
    {
        it('should remove a worker with a valid trust key from a protected gateway', async () =>
        {
            const id = await protectedGateway.addWorker(REMOTE_WORKERS.REMOVING);

            const promise = protectedGateway.removeWorker(id, VALUES.VALID_TRUST_KEY);

            await expect(promise).resolves.toBeUndefined();
            expect(() => protectedGateway.getWorker(id)).toThrow(new UnknownWorker(id));
        });

        it('should not remove a worker with an invalid trust key from a protected gateway', async () =>
        {
            const promise = protectedGateway.removeWorker(VALUES.UNKNOWN_WORKER_ID, VALUES.INVALID_TRUST_KEY);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });

        it('should not remove a worker with a missing trust key from a protected gateway', async () =>
        {
            const promise = protectedGateway.removeWorker(VALUES.UNKNOWN_WORKER_ID);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });
    });

    // TODO: Add tests for states
});
