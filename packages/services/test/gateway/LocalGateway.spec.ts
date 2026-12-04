
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';
import { ProcedureNotFound, Response, StatusCodes } from '@jitar/execution';

import States from '../../src/common/definitions/States';
import InvalidTrustKey from '../../src/gateway/errors/InvalidTrustKey';
import UnknownWorker from '../../src/gateway/errors/UnknownWorker';

import { LOCAL_GATEWAYS, REMOTE_WORKERS, REQUESTS, SCHEDULE_MANAGERS, VALUES } from './fixtures';

const publicGateway = LOCAL_GATEWAYS.PUBLIC;
const protectedGateway = LOCAL_GATEWAYS.PROTECTED;
const runningGateway = LOCAL_GATEWAYS.RUNNING;

describe('gateway/LocalGateway', () =>
{
    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = publicGateway.url;

            expect(url).toBe(VALUES.URL);
        });
    });

    describe('.trustKey', () =>
    {
        it('should have the configured trust key', () =>
        {
            const trustKey = protectedGateway.trustKey;

            expect(trustKey).toBe(VALUES.TRUST_KEY);
        });

        it('should not have a trust key when not configured', () =>
        {
            const trustKey = publicGateway.trustKey;

            expect(trustKey).toBeUndefined();
        });
    });

    describe('.start()', () =>
    {
        it('should be available when healthy', async () =>
        {
            const startingGateway = LOCAL_GATEWAYS.STARTING;

            await startingGateway.start();

            expect(startingGateway.state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when not healthy', async () =>
        {
            const unhealthyGateway = LOCAL_GATEWAYS.UNHEALTHY;

            await unhealthyGateway.start();

            expect(unhealthyGateway.state).toBe(States.UNAVAILABLE);
        });

        it('should stop monitoring workers, be stopped and rethrow when the health check fails', async () =>
        {
            const failingStartGateway = LOCAL_GATEWAYS.FAILING_START;

            const promise = failingStartGateway.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(SCHEDULE_MANAGERS.FAILING_START.lastTask.started).toBeFalsy();
            expect(failingStartGateway.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should be stopped', async () =>
        {
            const stoppingGateway = LOCAL_GATEWAYS.STOPPING;

            await stoppingGateway.stop();

            expect(stoppingGateway.state).toBe(States.STOPPED);
        });

        it('should stop monitoring workers, be stopped and rethrow when the health manager fails to stop', async () =>
        {
            const failingStopGateway = LOCAL_GATEWAYS.FAILING_STOP;

            const promise = failingStopGateway.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(SCHEDULE_MANAGERS.FAILING_STOP.lastTask.started).toBeFalsy();
            expect(failingStopGateway.state).toBe(States.STOPPED);
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should tell it is healthy when its health manager is healthy', async () =>
        {
            const healthy = await publicGateway.isHealthy();

            expect(healthy).toBeTruthy();
        });

        it('should tell it is not healthy when its health manager is not healthy', async () =>
        {
            const healthy = await LOCAL_GATEWAYS.UNHEALTHY.isHealthy();

            expect(healthy).toBeFalsy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get the health of its health manager', async () =>
        {
            const health = await publicGateway.getHealth();

            expect(health).toEqual(new Map([[VALUES.HEALTH_CHECK_NAME, true]]));
        });
    });

    describe('.addWorker(worker)', () =>
    {
        it('should add a worker without a trust key to a public gateway', async () =>
        {
            const emptyWorker = REMOTE_WORKERS.EMPTY;

            const id = await publicGateway.addWorker(emptyWorker);

            expect(id).toBe(emptyWorker.id);
            expect(publicGateway.getWorker(id)).toBe(emptyWorker);
            expect(emptyWorker.state).toBe(States.AVAILABLE);
        });

        it('should add a worker with a valid trust key to a protected gateway', async () =>
        {
            const trustedWorker = REMOTE_WORKERS.TRUSTED;

            const id = await protectedGateway.addWorker(trustedWorker);

            expect(protectedGateway.getWorker(id)).toBe(trustedWorker);
        });

        it('should not add a worker with an invalid trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.addWorker(REMOTE_WORKERS.UNTRUSTED);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });

        it('should not add a worker with a missing trust key to a protected gateway', async () =>
        {
            const promise = protectedGateway.addWorker(REMOTE_WORKERS.EMPTY);

            await expect(promise).rejects.toEqual(new InvalidTrustKey());
        });
    });

    describe('.getWorker(id)', () =>
    {
        it('should get a known worker by id', () =>
        {
            const worker = runningGateway.getWorker(REMOTE_WORKERS.RUNNING.id as string);

            expect(worker).toBe(REMOTE_WORKERS.RUNNING);
        });

        it('should throw an error when worker id is unknown', () =>
        {
            const run = () => runningGateway.getWorker(VALUES.UNKNOWN_WORKER_ID);

            expect(run).toThrow(new UnknownWorker(VALUES.UNKNOWN_WORKER_ID));
        });
    });

    describe('.reportWorker(id, state, trustKey?)', () =>
    {
        it('should report a worker with a valid trust key to a protected gateway', async () =>
        {
            const reportingWorker = REMOTE_WORKERS.REPORTING;
            const id = await protectedGateway.addWorker(reportingWorker);

            const promise = protectedGateway.reportWorker(id, States.UNAVAILABLE, VALUES.TRUST_KEY);

            await expect(promise).resolves.toBeUndefined();
            expect(reportingWorker.state).toBe(States.UNAVAILABLE);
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

        it('should not report an unknown worker', async () =>
        {
            const promise = publicGateway.reportWorker(VALUES.UNKNOWN_WORKER_ID, States.AVAILABLE);

            await expect(promise).rejects.toEqual(new UnknownWorker(VALUES.UNKNOWN_WORKER_ID));
        });
    });

    describe('.removeWorker(id, trustKey?)', () =>
    {
        it('should remove and stop a worker with a valid trust key from a protected gateway', async () =>
        {
            const removingWorker = REMOTE_WORKERS.REMOVING;
            const id = await protectedGateway.addWorker(removingWorker);

            const promise = protectedGateway.removeWorker(id, VALUES.TRUST_KEY);

            await expect(promise).resolves.toBeUndefined();
            expect(() => protectedGateway.getWorker(id)).toThrow(new UnknownWorker(id));
            expect(removingWorker.state).toBe(States.STOPPED);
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

        it('should not remove an unknown worker', async () =>
        {
            const promise = publicGateway.removeWorker(VALUES.UNKNOWN_WORKER_ID);

            await expect(promise).rejects.toEqual(new UnknownWorker(VALUES.UNKNOWN_WORKER_ID));
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should get the procedure names of its workers', () =>
        {
            const procedureNames = runningGateway.getProcedureNames();

            expect(procedureNames).toEqual(['first']);
        });
    });

    describe('.hasProcedure(name)', () =>
    {
        it('should confirm containing a procedure of its workers', () =>
        {
            const hasFirst = runningGateway.hasProcedure('first');

            expect(hasFirst).toBeTruthy();
        });

        it('should deny containing a procedure none of its workers has', () =>
        {
            const hasNonExisting = runningGateway.hasProcedure('nonExisting');

            expect(hasNonExisting).toBeFalsy();
        });
    });

    describe('.run(request)', () =>
    {
        it('should run the request on a worker that was just added', async () =>
        {
            const promise = runningGateway.run(REQUESTS.FIRST);

            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, VALUES.REMOTE_RESULT));
        });

        it('should not run a procedure none of its workers has', async () =>
        {
            const promise = runningGateway.run(REQUESTS.NON_EXISTING);

            await expect(promise).rejects.toEqual(new ProcedureNotFound('nonExisting'));
        });
    });
});
