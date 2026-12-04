
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';
import { ProcedureNotFound, Request, RunModes, Version } from '@jitar/execution';

import States from '../../src/common/definitions/States';
import HeaderKeys from '../../src/worker/definitions/HeaderKeys';
import RequestNotTrusted from '../../src/worker/errors/RequestNotTrusted';

import { DATA_ENCODING, DATES, LOCAL_WORKERS, REMOTES, SCHEDULE_MANAGERS, VALUES } from './fixtures';

const publicWorker = LOCAL_WORKERS.PUBLIC;
const protectedWorker = LOCAL_WORKERS.PROTECTED;
const unhealthyWorker = LOCAL_WORKERS.UNHEALTHY;
const reportingWorker = LOCAL_WORKERS.REPORTING;

describe('worker/LocalWorker', () =>
{
    describe('.id', () =>
    {
        it('should not have an id when not registered at a gateway', () =>
        {
            const id = publicWorker.id;

            expect(id).toBeUndefined();
        });

        it('should have the id it is given', () =>
        {
            protectedWorker.id = VALUES.WORKER_ID;

            expect(protectedWorker.id).toBe(VALUES.WORKER_ID);
        });
    });

    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = publicWorker.url;

            expect(url).toBe(VALUES.URL);
        });
    });

    describe('.trustKey', () =>
    {
        it('should have the configured trust key', () =>
        {
            const trustKey = protectedWorker.trustKey;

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
        it('should be available when healthy', async () =>
        {
            await publicWorker.start();

            expect(publicWorker.state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when not healthy', async () =>
        {
            await unhealthyWorker.start();

            expect(unhealthyWorker.state).toBe(States.UNAVAILABLE);
        });

        it('should register at the gateway and start reporting when configured', async () =>
        {
            const registeringWorker = LOCAL_WORKERS.REGISTERING;
            const remote = REMOTES.REGISTERING_GATEWAY;

            await registeringWorker.start();

            expect(registeringWorker.id).toBe(VALUES.WORKER_ID);
            expect(remote.connected).toBeTruthy();
            expect(remote.addedWorker).toEqual({ url: VALUES.URL, procedureNames: registeringWorker.getProcedureNames(), trustKey: VALUES.TRUST_KEY });
            expect(SCHEDULE_MANAGERS.REGISTERING.lastTask.started).toBeTruthy();
        });

        it('should start the gateway without registering when not configured', async () =>
        {
            const notRegisteringWorker = LOCAL_WORKERS.NOT_REGISTERING;
            const remote = REMOTES.NOT_REGISTERING_GATEWAY;

            await notRegisteringWorker.start();

            expect(notRegisteringWorker.id).toBeUndefined();
            expect(remote.connected).toBeTruthy();
            expect(remote.addedWorker).toBeUndefined();
        });

        it('should stop its managers and gateway, be stopped and rethrow when registering fails', async () =>
        {
            const notAddedWorker = LOCAL_WORKERS.NOT_ADDED;

            const promise = notAddedWorker.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(REMOTES.NOT_ADDING_GATEWAY.connected).toBeFalsy();
            expect(notAddedWorker.getProcedureNames()).toEqual([]);
            expect(SCHEDULE_MANAGERS.NOT_ADDED.lastTask.started).toBeFalsy();
            expect(notAddedWorker.state).toBe(States.STOPPED);
        });

        it('should stop its execution manager, be stopped and rethrow when its health manager fails to start', async () =>
        {
            const failingHealthWorker = LOCAL_WORKERS.FAILING_HEALTH;

            const promise = failingHealthWorker.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(REMOTES.FAILING_HEALTH_GATEWAY.connected).toBeFalsy();
            expect(failingHealthWorker.getProcedureNames()).toEqual([]);
            expect(failingHealthWorker.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should stop reporting, remove itself from the gateway and be stopped', async () =>
        {
            const stoppingWorker = LOCAL_WORKERS.STOPPING;
            const remote = REMOTES.STOPPING_GATEWAY;

            await stoppingWorker.stop();

            expect(SCHEDULE_MANAGERS.STOPPING.lastTask.started).toBeFalsy();
            expect(remote.removedWorker).toEqual({ id: VALUES.WORKER_ID, trustKey: VALUES.TRUST_KEY });
            expect(remote.connected).toBeFalsy();
            expect(stoppingWorker.state).toBe(States.STOPPED);
        });

        it('should stop its gateway without removing itself when it is not registered', async () =>
        {
            const unregisteredWorker = LOCAL_WORKERS.UNREGISTERED;
            const remote = REMOTES.UNREGISTERED_GATEWAY;

            await unregisteredWorker.stop();

            expect(remote.removedWorker).toBeUndefined();
            expect(remote.connected).toBeFalsy();
            expect(unregisteredWorker.state).toBe(States.STOPPED);
        });

        it('should stop when removing itself from the gateway fails', async () =>
        {
            const goneGatewayWorker = LOCAL_WORKERS.GONE_GATEWAY;

            await goneGatewayWorker.stop();

            expect(REMOTES.GONE_GATEWAY.connected).toBeFalsy();
            expect(goneGatewayWorker.getProcedureNames()).toEqual([]);
            expect(goneGatewayWorker.state).toBe(States.STOPPED);
        });

        it('should stop its managers, be stopped and rethrow when stopping the gateway fails', async () =>
        {
            const notDisconnectingWorker = LOCAL_WORKERS.NOT_DISCONNECTING;

            const promise = notDisconnectingWorker.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(notDisconnectingWorker.getProcedureNames()).toEqual([]);
            expect(notDisconnectingWorker.state).toBe(States.STOPPED);
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should get the names of the public and protected procedures', () =>
        {
            const procedureNames = protectedWorker.getProcedureNames();

            expect(procedureNames).toEqual(['public', 'echoDate', 'readEncoding', 'protected']);
        });
    });

    describe('.hasProcedure(name)', () =>
    {
        it('should confirm containing public and protected procedures', () =>
        {
            const hasPublic = protectedWorker.hasProcedure('public');
            const hasProtected = protectedWorker.hasProcedure('protected');

            expect(hasPublic).toBeTruthy();
            expect(hasProtected).toBeTruthy();
        });

        it('should deny containing private and non-existing procedures', () =>
        {
            const hasPrivate = protectedWorker.hasProcedure('private');
            const hasNonExisting = protectedWorker.hasProcedure('nonExisting');

            expect(hasPrivate).toBeFalsy();
            expect(hasNonExisting).toBeFalsy();
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should tell it is healthy when its health manager is healthy', async () =>
        {
            const healthy = await protectedWorker.isHealthy();

            expect(healthy).toBeTruthy();
        });

        it('should tell it is not healthy when its health manager is not healthy', async () =>
        {
            const healthy = await unhealthyWorker.isHealthy();

            expect(healthy).toBeFalsy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get the health of its health manager', async () =>
        {
            const health = await protectedWorker.getHealth();

            expect(health).toEqual(new Map([[VALUES.HEALTH_CHECK_NAME, true]]));
        });
    });

    describe('.isAvailable()', () =>
    {
        it('should tell it is available when started and healthy', () =>
        {
            const isAvailable = reportingWorker.isAvailable();

            expect(isAvailable).toBeTruthy();
        });

        it('should tell it is not available when not started', () =>
        {
            const isAvailable = protectedWorker.isAvailable();

            expect(isAvailable).toBeFalsy();
        });
    });

    // The state updates are covered by the start tests

    describe('.reportState(state)', () =>
    {
        it('should report the state to the gateway when registered', async () =>
        {
            await reportingWorker.reportState(States.UNAVAILABLE);

            expect(REMOTES.REPORTING_GATEWAY.reportedWorker).toEqual({ id: VALUES.WORKER_ID, state: States.UNAVAILABLE, trustKey: VALUES.TRUST_KEY });
        });

        it('should not report the state when not registered at a gateway', async () =>
        {
            await LOCAL_WORKERS.NOT_REGISTERING.reportState(States.UNAVAILABLE);

            expect(REMOTES.NOT_REGISTERING_GATEWAY.reportedWorker).toBeUndefined();
        });

        it('should not report the state when it has no gateway', async () =>
        {
            const promise = publicWorker.reportState(States.UNAVAILABLE);

            await expect(promise).resolves.toBeUndefined();
        });
    });

    describe('.run(request)', () =>
    {
        it('should run a public procedure without trust key', async () =>
        {
            const request = new Request('public', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await protectedWorker.run(request);

            expect(response.result).toBe('public');
        });

        it('should run a protected procedure with valid trust key', async () =>
        {
            const headers = new Map().set(HeaderKeys.JITAR_TRUST_KEY, VALUES.TRUST_KEY);
            const request = new Request('protected', Version.DEFAULT, new Map(), headers, RunModes.NORMAL);

            const response = await protectedWorker.run(request);

            expect(response.result).toBe('protected');
        });

        it('should not run a protected procedure with invalid trust key', async () =>
        {
            const headers = new Map().set(HeaderKeys.JITAR_TRUST_KEY, VALUES.INVALID_TRUST_KEY);
            const request = new Request('protected', Version.DEFAULT, new Map(), headers, RunModes.NORMAL);

            const promise = protectedWorker.run(request);

            await expect(promise).rejects.toEqual(new RequestNotTrusted());
        });

        it('should not run a protected procedure without trust key', async () =>
        {
            const request = new Request('protected', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const promise = protectedWorker.run(request);

            await expect(promise).rejects.toEqual(new RequestNotTrusted());
        });

        it('should run a protected procedure without trust key when the worker has none', async () =>
        {
            const request = new Request('protected', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await publicWorker.run(request);

            expect(response.result).toBe('protected');
        });

        it('should not run a private procedure', async () =>
        {
            const request = new Request('private', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const promise = protectedWorker.run(request);

            await expect(promise).rejects.toEqual(new ProcedureNotFound('private'));
        });

        it('should not run a non-existing procedure', async () =>
        {
            const request = new Request('nonExisting', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const promise = protectedWorker.run(request);

            await expect(promise).rejects.toEqual(new ProcedureNotFound('nonExisting'));
        });

        it('should not (de)serialize a request without data encoding', async () =>
        {
            const args = new Map().set('date', DATES.PLAIN);
            const request = new Request('echoDate', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await protectedWorker.run(request);

            expect(response.result).toBe(DATES.PLAIN);
        });

        it('should deserialize the arguments and serialize the result of a serialized request', async () =>
        {
            const args = new Map().set('date', DATES.SERIALIZED);
            const headers = new Map().set(DATA_ENCODING.KEY, DATA_ENCODING.SERIALIZED);
            const request = new Request('echoDate', Version.DEFAULT, args, headers, RunModes.NORMAL);

            const response = await protectedWorker.run(request);

            expect(response.result).toEqual(DATES.SERIALIZED);
        });

        it('should remove the data encoding header before execution', async () =>
        {
            const headers = new Map().set(DATA_ENCODING.KEY, DATA_ENCODING.SERIALIZED);
            const request = new Request('readEncoding', Version.DEFAULT, new Map(), headers, RunModes.NORMAL);

            const response = await protectedWorker.run(request);

            expect(response.result).toBeUndefined();
        });

        it('should run a procedure it does not have at the gateway', async () =>
        {
            const args = new Map().set('date', DATES.PLAIN);
            const request = new Request('remote', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await LOCAL_WORKERS.REMOTE.run(request);

            const remoteRequest = REMOTES.GATEWAY.request as Request;
            expect(remoteRequest.args.get('date')).toEqual(DATES.SERIALIZED);
            expect(remoteRequest.getHeader(DATA_ENCODING.KEY)).toBe(DATA_ENCODING.SERIALIZED);
            expect(remoteRequest.getHeader(HeaderKeys.JITAR_TRUST_KEY)).toBe(VALUES.TRUST_KEY);
            expect(response.result).toEqual(DATES.PLAIN);
        });

        it('should not send a trust key to the gateway when it has none', async () =>
        {
            const request = new Request('remote', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            await LOCAL_WORKERS.PUBLIC_REMOTE.run(request);

            const remoteRequest = REMOTES.PUBLIC_GATEWAY.request as Request;
            expect(remoteRequest.getHeader(DATA_ENCODING.KEY)).toBe(DATA_ENCODING.SERIALIZED);
            expect(remoteRequest.getHeader(HeaderKeys.JITAR_TRUST_KEY)).toBeUndefined();
        });
    });

    describe('reporting', () =>
    {
        it('should report its updated state to the gateway', async () =>
        {
            await SCHEDULE_MANAGERS.REPORTING.lastTask.execute();

            expect(REMOTES.REPORTING_GATEWAY.reportedWorker).toEqual({ id: VALUES.WORKER_ID, state: States.AVAILABLE, trustKey: VALUES.TRUST_KEY });
        });

        it('should register again and report with its new id when the gateway does not know its id', async () =>
        {
            const forgottenWorker = LOCAL_WORKERS.FORGOTTEN;

            await SCHEDULE_MANAGERS.FORGOTTEN.lastTask.execute();

            expect(forgottenWorker.id).toBe(VALUES.WORKER_ID);
            expect(REMOTES.FORGETFUL_GATEWAY.reportedWorker).toEqual({ id: VALUES.WORKER_ID, state: States.AVAILABLE, trustKey: VALUES.TRUST_KEY });
        });

        it('should not register again when reporting fails for another reason', async () =>
        {
            const promise = SCHEDULE_MANAGERS.FAILING.lastTask.execute();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(LOCAL_WORKERS.FAILING.id).toBe(VALUES.UNKNOWN_WORKER_ID);
        });
    });
});
