
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';
import { Request, Response, RunModes, StatusCodes, Version } from '@jitar/execution';

import States from '../../src/common/definitions/States';

import { REMOTE_WORKERS, REMOTES, VALUES } from './fixtures';

const generalWorker = REMOTE_WORKERS.GENERAL;
const publicWorker = REMOTE_WORKERS.PUBLIC;

describe('worker/RemoteWorker', () =>
{
    describe('.id', () =>
    {
        it('should not have an id by default', () =>
        {
            const id = generalWorker.id;

            expect(id).toBeUndefined();
        });

        it('should have the id it is given', () =>
        {
            publicWorker.id = VALUES.WORKER_ID;

            expect(publicWorker.id).toBe(VALUES.WORKER_ID);
        });
    });

    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = generalWorker.url;

            expect(url).toBe(VALUES.URL);
        });
    });

    describe('.trustKey', () =>
    {
        it('should have the configured trust key', () =>
        {
            const trustKey = generalWorker.trustKey;

            expect(trustKey).toBe(VALUES.TRUST_KEY);
        });

        it('should not have a trust key when not configured', () =>
        {
            const trustKey = publicWorker.trustKey;

            expect(trustKey).toBeUndefined();
        });
    });

    describe('.start()', () =>
    {
        it('should connect to the remote and be available without reporting', async () =>
        {
            const startingWorker = REMOTE_WORKERS.STARTING;

            await startingWorker.start();

            expect(REMOTES.STARTING_WORKER.connected).toBeTruthy();
            expect(startingWorker.state).toBe(States.AVAILABLE);
        });

        it('should be stopped and rethrow when connecting to the remote fails', async () =>
        {
            const failingStartWorker = REMOTE_WORKERS.FAILING_START;

            const promise = failingStartWorker.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStartWorker.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should disconnect from the remote and be stopped', async () =>
        {
            const stoppingWorker = REMOTE_WORKERS.STOPPING;

            await stoppingWorker.stop();

            expect(REMOTES.STOPPING_WORKER.connected).toBeFalsy();
            expect(stoppingWorker.state).toBe(States.STOPPED);
        });

        it('should disconnect from the remote when it got the stopped state by not reporting', async () =>
        {
            const degradedWorker = REMOTE_WORKERS.DEGRADED;

            await degradedWorker.stop();

            expect(REMOTES.DEGRADED_WORKER.connected).toBeFalsy();
            expect(degradedWorker.state).toBe(States.STOPPED);
        });

        it('should not disconnect from the remote when it never connected', async () =>
        {
            const neverStartedWorker = REMOTE_WORKERS.NEVER_STARTED;

            const promise = neverStartedWorker.stop();

            await expect(promise).resolves.toBeUndefined();
            expect(neverStartedWorker.state).toBe(States.STOPPED);
        });

        it('should be stopped and rethrow when disconnecting from the remote fails', async () =>
        {
            const failingStopWorker = REMOTE_WORKERS.FAILING_STOP;

            const promise = failingStopWorker.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStopWorker.state).toBe(States.STOPPED);
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should get the configured procedure names', () =>
        {
            const procedureNames = generalWorker.getProcedureNames();

            expect(procedureNames).toEqual(['first', 'second']);
        });

        it('should keep the procedure names it was created with when the given set changes', () =>
        {
            const procedureNames = REMOTE_WORKERS.COPYING.getProcedureNames();

            expect(procedureNames).toEqual(['first']);
        });
    });

    describe('.hasProcedure(name)', () =>
    {
        it('should confirm containing a configured procedure', () =>
        {
            const hasFirst = generalWorker.hasProcedure('first');

            expect(hasFirst).toBeTruthy();
        });

        it('should deny containing a procedure that is not configured', () =>
        {
            const hasThird = generalWorker.hasProcedure('third');

            expect(hasThird).toBeFalsy();
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should get the health status of the remote', async () =>
        {
            const healthy = await REMOTE_WORKERS.UNHEALTHY.isHealthy();

            expect(healthy).toBeFalsy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get the health of the remote', async () =>
        {
            const health = await generalWorker.getHealth();

            expect(health).toEqual(new Map([[VALUES.HEALTH_CHECK_NAME, true]]));
        });
    });

    describe('.isAvailable()', () =>
    {
        it('should tell it is available when reported available', () =>
        {
            const isAvailable = generalWorker.isAvailable();

            expect(isAvailable).toBeTruthy();
        });

        it('should tell it is not available when not reported available', () =>
        {
            const isAvailable = publicWorker.isAvailable();

            expect(isAvailable).toBeFalsy();
        });
    });

    describe('.updateState()', () =>
    {
        it('should keep the reported state when reported recently', async () =>
        {
            const state = await generalWorker.updateState();

            expect(state).toBe(States.AVAILABLE);
        });

        it('should be stopped when it did not report in time', async () =>
        {
            const state = await REMOTE_WORKERS.EXPIRED.updateState();

            expect(state).toBe(States.STOPPED);
        });
    });

    describe('.reportState(state)', () =>
    {
        it('should take the reported state', async () =>
        {
            const reportingWorker = REMOTE_WORKERS.REPORTING;

            await reportingWorker.reportState(States.UNAVAILABLE);

            expect(reportingWorker.state).toBe(States.UNAVAILABLE);
        });
    });

    describe('.run(request)', () =>
    {
        it('should run the request at the remote', async () =>
        {
            const request = new Request('first', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await generalWorker.run(request);

            expect(response).toEqual(new Response(StatusCodes.OK, VALUES.REMOTE_RESULT));
            expect(REMOTES.WORKER.request).toBe(request);
        });
    });
});
