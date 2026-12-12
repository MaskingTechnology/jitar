
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { Request, RunModes, Version } from '@jitar/execution';
import { States as MiddlewareStates } from '@jitar/middleware';
import { States as ScheduleStates } from '@jitar/scheduling';
import { LocalWorker } from '@jitar/services';

import type Client from '../../src/client/Client';
import ClientRestartNotSupported from '../../src/client/errors/ClientRestartNotSupported';
import StartingClientFailed from '../../src/client/errors/StartingClientFailed';
import StoppingClientFailed from '../../src/client/errors/StoppingClientFailed';
import LifecycleStates from '../../src/definitions/LifecycleStates';

import { CLIENT_MIDDLEWARE_MANAGERS, CLIENT_SCHEDULE_MANAGERS, CLIENTS, ERRORS, GLOBALS, VALUES, resetGlobals } from './fixtures';

describe('client/Client', () =>
{
    // Only one client can be built per process (see the runtime globals), so every lifecycle test builds its own
    // client, and the globals are reset afterwards, because a stopped client keeps them.

    describe('.start()', () =>
    {
        afterEach(() =>
        {
            resetGlobals();
        });

        it('should throw, stop what did start and not start the schedule manager when the set up fails', async () =>
        {
            const startFailingClient = CLIENTS.START_FAILING();

            const promise = startFailingClient.start();

            await expect(promise).rejects.toEqual(new StartingClientFailed(ERRORS.CONNECT));
            await expect(promise).rejects.toHaveProperty('cause', ERRORS.CONNECT);
            expect(CLIENT_MIDDLEWARE_MANAGERS.START_FAILING.state).toBe(MiddlewareStates.STOPPED);
            expect(CLIENT_SCHEDULE_MANAGERS.START_FAILING.state).toBe(ScheduleStates.CREATED);
            expect(startFailingClient.state).toBe(LifecycleStates.STOPPED);
        });

        it('should start the schedule manager', async () =>
        {
            const startedClient = CLIENTS.STARTED();

            await startedClient.start();

            expect(CLIENT_SCHEDULE_MANAGERS.STARTED.state).toBe(ScheduleStates.STARTED);
        });

        it('should only start once when started twice', async () =>
        {
            const doubleStartClient = CLIENTS.DOUBLE_START();
            await doubleStartClient.start();

            const promise = doubleStartClient.start();

            await expect(promise).resolves.toBeUndefined();
            const state = doubleStartClient.state;
            await doubleStartClient.stop();
            expect(state).toBe(LifecycleStates.STARTED);
        });

        it('should refuse to restart after stopping', async () =>
        {
            const restartClient = CLIENTS.RESTART();
            await restartClient.start();
            await restartClient.stop();

            const promise = restartClient.start();

            await expect(promise).rejects.toEqual(new ClientRestartNotSupported());
            expect(restartClient.state).toBe(LifecycleStates.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        afterEach(() =>
        {
            resetGlobals();
        });

        it('should keep the runtime globals registered', async () =>
        {
            const client = CLIENTS.GENERAL();
            await client.start();

            await client.stop();

            expect(GLOBALS.RUN).toBeDefined();
        });

        it('should stop the schedule manager', async () =>
        {
            const stoppedClient = CLIENTS.STOPPED();
            await stoppedClient.start();

            await stoppedClient.stop();

            expect(CLIENT_SCHEDULE_MANAGERS.STOPPED.state).toBe(ScheduleStates.STOPPED);
        });

        it('should throw and be stopped when the tear down fails', async () =>
        {
            const stopFailingClient = CLIENTS.STOP_FAILING();
            await stopFailingClient.start();

            const promise = stopFailingClient.stop();

            await expect(promise).rejects.toEqual(new StoppingClientFailed(ERRORS.DISCONNECT));
            expect(stopFailingClient.state).toBe(LifecycleStates.STOPPED);
        });

        it('should only stop once when stopped twice', async () =>
        {
            const doubleStopClient = CLIENTS.DOUBLE_STOP();
            await doubleStopClient.start();
            await doubleStopClient.stop();

            const promise = doubleStopClient.stop();

            await expect(promise).resolves.toBeUndefined();
            expect(doubleStopClient.state).toBe(LifecycleStates.STOPPED);
        });
    });

    describe('started client', () =>
    {
        let client: Client;

        beforeAll(async () =>
        {
            client = CLIENTS.GENERAL();

            await client.start();
        });

        afterAll(async () =>
        {
            await client.stop();

            resetGlobals();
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
});
