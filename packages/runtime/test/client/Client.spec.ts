
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Request, RunModes, Version } from '@jitar/execution';
import { States } from '@jitar/middleware';
import { LocalWorker } from '@jitar/services';

import ClientRestartNotSupported from '../../src/client/errors/ClientRestartNotSupported';
import StartingClientFailed from '../../src/client/errors/StartingClientFailed';
import StoppingClientFailed from '../../src/client/errors/StoppingClientFailed';
import LifecycleStates from '../../src/definitions/LifecycleStates';

import { CLIENT_MIDDLEWARE_MANAGERS, CLIENTS, ERRORS, VALUES } from './fixtures';

const client = CLIENTS.GENERAL;

describe('client/Client', () =>
{
    beforeAll(async () =>
    {
        await client.start();
    });

    afterAll(async () =>
    {
        await client.stop();
    });

    describe('.worker', () =>
    {
        it('should provide a local worker connected to the remote url', () =>
        {
            const worker = client.worker;

            expect(worker).toBeInstanceOf(LocalWorker);
            expect(worker.url).toBe(VALUES.REMOTE_URL);
        });
    });

    describe('.start()', () =>
    {
        // Successful starting is already done in the beforeAll

        it('should throw and stop what did start when the set up fails', async () =>
        {
            const promise = CLIENTS.START_FAILING.start();

            await expect(promise).rejects.toEqual(new StartingClientFailed(ERRORS.CONNECT));
            await expect(promise).rejects.toHaveProperty('cause', ERRORS.CONNECT);
            expect(CLIENT_MIDDLEWARE_MANAGERS.START_FAILING.state).toBe(States.STOPPED);
            expect(CLIENTS.START_FAILING.state).toBe(LifecycleStates.STOPPED);
        });

        it('should only start once when started twice', async () =>
        {
            const doubleStartClient = CLIENTS.DOUBLE_START;
            await doubleStartClient.start();

            const promise = doubleStartClient.start();

            await expect(promise).resolves.toBeUndefined();
            const state = doubleStartClient.state;
            await doubleStartClient.stop();
            expect(state).toBe(LifecycleStates.STARTED);
        });

        it('should refuse to restart after stopping', async () =>
        {
            const restartClient = CLIENTS.RESTART;
            await restartClient.start();
            await restartClient.stop();

            const promise = restartClient.start();

            await expect(promise).rejects.toEqual(new ClientRestartNotSupported());
            expect(restartClient.state).toBe(LifecycleStates.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        // Successful stopping is already done in the afterAll

        it('should throw and be stopped when the tear down fails', async () =>
        {
            const stopFailingClient = CLIENTS.STOP_FAILING;
            await stopFailingClient.start();

            const promise = stopFailingClient.stop();

            await expect(promise).rejects.toEqual(new StoppingClientFailed(ERRORS.DISCONNECT));
            expect(stopFailingClient.state).toBe(LifecycleStates.STOPPED);
        });

        it('should only stop once when stopped twice', async () =>
        {
            const doubleStopClient = CLIENTS.DOUBLE_STOP;
            await doubleStopClient.start();
            await doubleStopClient.stop();

            const promise = doubleStopClient.stop();

            await expect(promise).resolves.toBeUndefined();
            expect(doubleStopClient.state).toBe(LifecycleStates.STOPPED);
        });
    });

    describe('.getTrustKey()', () =>
    {
        it('should not have a trust key', () =>
        {
            const trustKey = client.getTrustKey();

            expect(trustKey).toBeUndefined();
        });
    });

    describe('.run(request)', () =>
    {
        it('should run a local procedure through the middleware', async () =>
        {
            const args = new Map().set('name', 'Jitar');
            const request = new Request('greet', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await client.run(request);

            expect(response.result).toBe('Hello Jitar');
            expect(response.getHeader(VALUES.MIDDLEWARE_HEADER)).toBe('true');
        });
    });

    describe('.runInternal(request)', () =>
    {
        // Internal requests come from the application itself (via the global '__run'),
        // so on the client they are pooled and still pass through the middleware.

        it('should run a procedure through the request pool and the middleware', async () =>
        {
            const args = new Map().set('name', 'Jitar');
            const request = new Request('greet', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await client.runInternal(request);

            expect(response.result).toBe('Hello Jitar');
            expect(response.getHeader(VALUES.MIDDLEWARE_HEADER)).toBe('true');
        });
    });
});
