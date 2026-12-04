
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';
import { Response, StatusCodes } from '@jitar/execution';
import { FileNotFound } from '@jitar/sourcing';

import States from '../../src/common/definitions/States';

import { FILES, LOCAL_PROXIES, PROVIDERS, REQUESTS, RUNNERS, VALUES } from './fixtures';

const generalProxy = LOCAL_PROXIES.GENERAL;

describe('proxy/LocalProxy', () =>
{
    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = generalProxy.url;

            expect(url).toBe(VALUES.URL);
        });
    });

    describe('.trustKey', () =>
    {
        it('should have the trust key of the runner', () =>
        {
            const trustKey = generalProxy.trustKey;

            expect(trustKey).toBe(VALUES.TRUST_KEY);
        });

        it('should not have a trust key when its runner is a dummy', () =>
        {
            const trustKey = LOCAL_PROXIES.PROVIDING.trustKey;

            expect(trustKey).toBeUndefined();
        });
    });

    describe('.provider', () =>
    {
        it('should have the configured provider', () =>
        {
            const provider = generalProxy.provider;

            expect(provider).toBe(PROVIDERS.GENERAL);
        });
    });

    describe('.runner', () =>
    {
        it('should have the configured runner', () =>
        {
            const runner = generalProxy.runner;

            expect(runner).toBe(RUNNERS.GENERAL);
        });
    });

    describe('.start()', () =>
    {
        it('should start the provider and runner and be available when healthy', async () =>
        {
            const startingProxy = LOCAL_PROXIES.STARTING;

            await startingProxy.start();

            expect(PROVIDERS.STARTING.state).toBe(States.AVAILABLE);
            expect(RUNNERS.STARTING.state).toBe(States.AVAILABLE);
            expect(startingProxy.state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when not healthy', async () =>
        {
            const unhealthyProxy = LOCAL_PROXIES.UNHEALTHY_RUNNER;

            await unhealthyProxy.start();

            expect(unhealthyProxy.state).toBe(States.UNAVAILABLE);
        });

        it('should stop the started provider, be stopped and rethrow when the runner fails to start', async () =>
        {
            const failingStartProxy = LOCAL_PROXIES.FAILING_START;

            const promise = failingStartProxy.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(PROVIDERS.ROLLING_BACK.state).toBe(States.STOPPED);
            expect(failingStartProxy.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should stop the provider and runner and be stopped', async () =>
        {
            const stoppingProxy = LOCAL_PROXIES.STOPPING;

            await stoppingProxy.stop();

            expect(PROVIDERS.STOPPING.state).toBe(States.STOPPED);
            expect(RUNNERS.STOPPING.state).toBe(States.STOPPED);
            expect(stoppingProxy.state).toBe(States.STOPPED);
        });

        it('should stop the provider, be stopped and rethrow when the runner fails to stop', async () =>
        {
            const failingStopProxy = LOCAL_PROXIES.FAILING_STOP;

            const promise = failingStopProxy.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(PROVIDERS.STOPPING_BESIDE_FAILURE.state).toBe(States.STOPPED);
            expect(failingStopProxy.state).toBe(States.STOPPED);
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should tell it is healthy when the provider and runner are healthy', async () =>
        {
            const healthy = await generalProxy.isHealthy();

            expect(healthy).toBeTruthy();
        });

        it('should tell it is not healthy when the provider is not healthy', async () =>
        {
            const healthy = await LOCAL_PROXIES.UNHEALTHY_PROVIDER.isHealthy();

            expect(healthy).toBeFalsy();
        });

        it('should tell it is not healthy when the runner is not healthy', async () =>
        {
            const healthy = await LOCAL_PROXIES.UNHEALTHY_RUNNER.isHealthy();

            expect(healthy).toBeFalsy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should combine the health of the provider and runner', async () =>
        {
            const health = await LOCAL_PROXIES.UNHEALTHY_RUNNER.getHealth();

            expect(health).toEqual(new Map([['provider', true], ['runner', false]]));
        });
    });

    describe('.updateState()', () =>
    {
        it('should be unavailable when the provider is not healthy', async () =>
        {
            const state = await LOCAL_PROXIES.UNHEALTHY_PROVIDER.updateState();

            expect(state).toBe(States.UNAVAILABLE);
        });
    });

    describe('.provide(filename)', () =>
    {
        it('should provide a file from the provider', async () =>
        {
            const promise = generalProxy.provide(FILES.TEXT.path);

            await expect(promise).resolves.toBe(FILES.TEXT);
        });

        it('should not provide a file the provider does not have', async () =>
        {
            const promise = generalProxy.provide('nonExisting.txt');

            await expect(promise).rejects.toEqual(new FileNotFound('nonExisting.txt'));
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should get the procedure names of the runner', () =>
        {
            const procedureNames = generalProxy.getProcedureNames();

            expect(procedureNames).toEqual(['first']);
        });
    });

    describe('.hasProcedure(fqn)', () =>
    {
        it('should confirm containing a procedure of the runner', () =>
        {
            const hasFirst = generalProxy.hasProcedure('first');

            expect(hasFirst).toBeTruthy();
        });

        it('should deny containing a procedure the runner does not have', () =>
        {
            const hasNonExisting = generalProxy.hasProcedure('nonExisting');

            expect(hasNonExisting).toBeFalsy();
        });
    });

    describe('.run(request)', () =>
    {
        it('should run the request on the runner', async () =>
        {
            const promise = generalProxy.run(REQUESTS.FIRST);

            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, 'first'));
        });
    });
});
