
import { describe, expect, it } from 'vitest';

import { NotImplemented, ServerError } from '@jitar/errors';
import { Response, StatusCodes } from '@jitar/execution';

import States from '../../src/common/definitions/States';

import { REMOTE_GATEWAYS, REMOTE_WORKERS, REMOTES, REQUESTS, VALUES } from './fixtures';

const generalGateway = REMOTE_GATEWAYS.GENERAL;
const gatewayRemote = REMOTES.GATEWAY;

describe('gateway/RemoteGateway', () =>
{
    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = generalGateway.url;

            expect(url).toBe(VALUES.GATEWAY_URL);
        });
    });

    describe('.trustKey', () =>
    {
        it('should never have a trust key', () =>
        {
            const trustKey = generalGateway.trustKey;

            expect(trustKey).toBeUndefined();
        });
    });

    describe('.start()', () =>
    {
        it('should connect to the remote and be available when healthy', async () =>
        {
            const startingGateway = REMOTE_GATEWAYS.STARTING;

            await startingGateway.start();

            expect(REMOTES.STARTING_GATEWAY.connected).toBeTruthy();
            expect(startingGateway.state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when the remote is not healthy', async () =>
        {
            const unhealthyGateway = REMOTE_GATEWAYS.UNHEALTHY;

            await unhealthyGateway.start();

            expect(unhealthyGateway.state).toBe(States.UNAVAILABLE);
        });

        it('should be stopped and rethrow when connecting to the remote fails', async () =>
        {
            const failingStartGateway = REMOTE_GATEWAYS.FAILING_START;

            const promise = failingStartGateway.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStartGateway.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should disconnect from the remote and be stopped', async () =>
        {
            const stoppingGateway = REMOTE_GATEWAYS.STOPPING;

            await stoppingGateway.stop();

            expect(REMOTES.STOPPING_GATEWAY.connected).toBeFalsy();
            expect(stoppingGateway.state).toBe(States.STOPPED);
        });

        it('should be stopped and rethrow when disconnecting from the remote fails', async () =>
        {
            const failingStopGateway = REMOTE_GATEWAYS.FAILING_STOP;

            const promise = failingStopGateway.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStopGateway.state).toBe(States.STOPPED);
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should get the health status of the remote', async () =>
        {
            const healthy = await generalGateway.isHealthy();

            expect(healthy).toBeTruthy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get the health of the remote', async () =>
        {
            const health = await generalGateway.getHealth();

            expect(health).toEqual(new Map([[VALUES.HEALTH_CHECK_NAME, true]]));
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => generalGateway.getProcedureNames();

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.hasProcedure(name)', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => generalGateway.hasProcedure('first');

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.addWorker(worker)', () =>
    {
        it('should add the worker at the remote', async () =>
        {
            const id = await generalGateway.addWorker(REMOTE_WORKERS.TRUSTED);

            expect(id).toBe(VALUES.WORKER_ID);
            expect(gatewayRemote.addedWorker).toEqual({ url: VALUES.URL, procedureNames: ['first'], trustKey: VALUES.TRUST_KEY });
        });
    });

    describe('.reportWorker(id, state, trustKey?)', () =>
    {
        it('should report the worker at the remote', async () =>
        {
            await generalGateway.reportWorker(VALUES.WORKER_ID, States.AVAILABLE, VALUES.TRUST_KEY);

            expect(gatewayRemote.reportedWorker).toEqual({ id: VALUES.WORKER_ID, state: States.AVAILABLE, trustKey: VALUES.TRUST_KEY });
        });
    });

    describe('.removeWorker(id, trustKey?)', () =>
    {
        it('should remove the worker at the remote', async () =>
        {
            await generalGateway.removeWorker(VALUES.WORKER_ID, VALUES.TRUST_KEY);

            expect(gatewayRemote.removedWorker).toEqual({ id: VALUES.WORKER_ID, trustKey: VALUES.TRUST_KEY });
        });
    });

    describe('.run(request)', () =>
    {
        it('should run the request at the remote', async () =>
        {
            const response = await generalGateway.run(REQUESTS.FIRST);

            expect(response).toEqual(new Response(StatusCodes.OK, VALUES.REMOTE_RESULT));
            expect(gatewayRemote.request).toBe(REQUESTS.FIRST);
        });
    });
});
