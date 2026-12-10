
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { InvalidVersionNumber, Request, RunModes, StatusCodes, Version } from '@jitar/execution';
import { States as ScheduleStates } from '@jitar/scheduling';
import { ModuleNotLoaded } from '@jitar/sourcing';

import LifecycleStates from '../../src/definitions/LifecycleStates';
import ContentTypes from '../../src/server/definitions/ContentTypes';
import InvalidProcedureName from '../../src/server/errors/InvalidProcedureName';
import InvalidWorkerState from '../../src/server/errors/InvalidWorkerState';
import LocalGatewayNotAvailable from '../../src/server/errors/LocalGatewayNotAvailable';
import MissingProcedureName from '../../src/server/errors/MissingProcedureName';
import ServerRestartNotSupported from '../../src/server/errors/ServerRestartNotSupported';
import StartingServerFailed from '../../src/server/errors/StartingServerFailed';
import StoppingServerFailed from '../../src/server/errors/StoppingServerFailed';
import type Server from '../../src/server/Server';

import { ADD_WORKER_REQUESTS, ERRORS, FILES, GLOBALS, MIDDLEWARES, PROVIDERS, REMOVE_WORKER_REQUESTS, REPORT_WORKER_REQUESTS, RUN_REQUESTS, SERVER_SCHEDULE_MANAGERS, SERVERS, SOURCING_MANAGERS, VALUES, WRITERS, resetGlobals } from './fixtures';

// Only one server can be built per process (see the runtime globals), and a stopped server keeps them.
// The lifecycle tests build their own server and reset the globals afterwards. The operations are tested
// per server variant, each started before its group (or before each test, for servers that collect state
// such as added workers), and stopped (and the globals reset) after it.

function useStartedServer(createServer: () => Server, perTest = false): () => Server
{
    let server: Server;

    const setUp = async () =>
    {
        server = createServer();

        await server.start();
    };

    const tearDown = async () =>
    {
        await server.stop();

        resetGlobals();
    };

    if (perTest)
    {
        beforeEach(setUp);
        afterEach(tearDown);
    }
    else
    {
        beforeAll(setUp);
        afterAll(tearDown);
    }

    return () => server;
}

describe('server/Server', () =>
{
    describe('.start()', () =>
    {
        afterEach(() =>
        {
            resetGlobals();
        });

        it('should throw and be stopped when the set up fails', async () =>
        {
            const resourcesFailingServer = SERVERS.RESOURCES_FAILING();

            const promise = resourcesFailingServer.start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(new ModuleNotLoaded('unknown.js', undefined)));
            expect(resourcesFailingServer.state).toBe(LifecycleStates.STOPPED);
        });

        it('should start the schedule manager', async () =>
        {
            const scheduleStartingServer = SERVERS.SCHEDULE_STARTING();

            await scheduleStartingServer.start();

            expect(SERVER_SCHEDULE_MANAGERS.STARTED.state).toBe(ScheduleStates.STARTED);
        });

        it('should only start once when started twice', async () =>
        {
            const doubleStartServer = SERVERS.DOUBLE_START();
            await doubleStartServer.start();

            await doubleStartServer.start();

            const state = doubleStartServer.state;
            await doubleStartServer.stop();
            expect(state).toBe(LifecycleStates.STARTED);
            expect(SOURCING_MANAGERS.DOUBLE_START.imported).toEqual(['setUp.js', 'tearDown.js']);
        });

        it('should refuse to restart after stopping', async () =>
        {
            const restartServer = SERVERS.RESTART();
            await restartServer.start();
            await restartServer.stop();

            const promise = restartServer.start();

            await expect(promise).rejects.toEqual(new ServerRestartNotSupported());
            expect(restartServer.state).toBe(LifecycleStates.STOPPED);
        });

        it('should roll back, run the tear down scripts and not start the schedule manager when the proxy fails to start', async () =>
        {
            const promise = SERVERS.PROXY_START_FAILING().start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(ERRORS.START));
            await expect(promise).rejects.toHaveProperty('cause', ERRORS.START);
            expect(SOURCING_MANAGERS.START_ROLLBACK.imported).toEqual(['setUp.js', 'tearDown.js']);
            expect(SERVER_SCHEDULE_MANAGERS.START_FAILING.state).toBe(ScheduleStates.CREATED);
        });

        it('should not run the tear down scripts when a set up script fails', async () =>
        {
            const promise = SERVERS.SET_UP_FAILING().start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(new ModuleNotLoaded('unknown.js', undefined)));
            expect(SOURCING_MANAGERS.SET_UP_FAILING.imported).toEqual(['unknown.js']);
        });

        it('should keep the start error and log a warning when the roll back fails', async () =>
        {
            const rollbackFailingServer = SERVERS.ROLLBACK_FAILING();
            WRITERS.MEMORY.clear();

            const promise = rollbackFailingServer.start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(ERRORS.START));
            await expect(promise).rejects.toHaveProperty('cause', ERRORS.START);
            const warning = WRITERS.MEMORY.messages.find(message => message.includes('[WARN]'));
            expect(warning).toContain(`Failed to roll back the server start (${new ModuleNotLoaded('unknown.js', undefined).message})`);
        });

        it('should log the procedure names of a local worker', async () =>
        {
            const loggingWorkerServer = SERVERS.LOGGING_WORKER();
            WRITERS.MEMORY.clear();

            await loggingWorkerServer.start();

            await loggingWorkerServer.stop();
            const procedureMessage = WRITERS.MEMORY.messages.find(message => message.includes('RPC procedures:'));
            expect(procedureMessage).toBeDefined();
            expect(procedureMessage).toContain('greet');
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
            const stoppedServer = SERVERS.STOPPED();
            await stoppedServer.start();

            await stoppedServer.stop();

            expect(GLOBALS.RUN).toBeDefined();
        });

        it('should stop the schedule manager', async () =>
        {
            const scheduleStoppingServer = SERVERS.SCHEDULE_STOPPING();
            await scheduleStoppingServer.start();

            await scheduleStoppingServer.stop();

            expect(SERVER_SCHEDULE_MANAGERS.STOPPED.state).toBe(ScheduleStates.STOPPED);
        });

        it('should throw and be stopped when the tear down fails', async () =>
        {
            const tearDownFailingServer = SERVERS.TEAR_DOWN_FAILING();
            await tearDownFailingServer.start();

            const promise = tearDownFailingServer.stop();

            await expect(promise).rejects.toEqual(new StoppingServerFailed(new ModuleNotLoaded('unknown.js', undefined)));
            expect(tearDownFailingServer.state).toBe(LifecycleStates.STOPPED);
        });

        it('should only stop once when stopped twice', async () =>
        {
            const doubleStopServer = SERVERS.DOUBLE_STOP();
            await doubleStopServer.start();
            await doubleStopServer.stop();

            await doubleStopServer.stop();

            expect(doubleStopServer.state).toBe(LifecycleStates.STOPPED);
            expect(SOURCING_MANAGERS.DOUBLE_STOP.imported).toEqual(['setUp.js', 'tearDown.js']);
        });

        it('should not stop a server that is not started', async () =>
        {
            const notStartedServer = SERVERS.NOT_STARTED();

            await notStartedServer.stop();

            expect(notStartedServer.state).toBe(LifecycleStates.CREATED);
        });
    });

    describe('operations when not started', () =>
    {
        afterEach(() =>
        {
            resetGlobals();
        });

        it('should respond service unavailable to all operations before starting', async () =>
        {
            const notStartedServer = SERVERS.NOT_STARTED();
            const expected = { result: 'Server is not started', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVICE_UNAVAILABLE };

            const responses = await Promise.all([
                notStartedServer.run(RUN_REQUESTS.GREET),
                notStartedServer.provide({ filename: 'index.html' }),
                notStartedServer.getHealth(),
                notStartedServer.isHealthy(),
                notStartedServer.addWorker(ADD_WORKER_REQUESTS.GENERAL),
                notStartedServer.reportWorker(REPORT_WORKER_REQUESTS.UNKNOWN),
                notStartedServer.removeWorker(REMOVE_WORKER_REQUESTS.UNKNOWN)
            ]);

            responses.forEach(response => expect(response).toEqual(expected));
        });

        it('should respond service unavailable to a run after stopping', async () =>
        {
            const stoppedServer = SERVERS.STOPPED();
            await stoppedServer.start();
            await stoppedServer.stop();

            const response = await stoppedServer.run(RUN_REQUESTS.GREET);

            expect(response).toEqual({ result: 'Server is not started', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVICE_UNAVAILABLE });
        });
    });

    describe('worker server', () =>
    {
        const workerServer = useStartedServer(SERVERS.WORKER);

        beforeEach(() =>
        {
            MIDDLEWARES.MEMORY.clear();
        });

        describe('.getTrustKey()', () =>
        {
            it('should provide the trust key of the proxy', () =>
            {
                const trustKey = workerServer().getTrustKey();

                expect(trustKey).toBe(VALUES.TRUST_KEY);
            });
        });

        describe('.getHealth()', () =>
        {
            it('should respond the health as json', async () =>
            {
                const response = await workerServer().getHealth();

                expect(response).toEqual({ result: { provider: true }, contentType: ContentTypes.JSON, headers: {}, status: StatusCodes.OK });
            });
        });

        describe('.isHealthy()', () =>
        {
            it('should respond the health status as boolean', async () =>
            {
                const response = await workerServer().isHealthy();

                expect(response).toEqual({ result: true, contentType: ContentTypes.BOOLEAN, headers: {}, status: StatusCodes.OK });
            });
        });

        describe('.provide(provideRequest)', () =>
        {
            it('should respond the content and type of the file', async () =>
            {
                const response = await workerServer().provide({ filename: 'index.html' });

                expect(response).toEqual({ result: FILES.INDEX.content, contentType: FILES.INDEX.type, headers: {}, status: StatusCodes.OK });
            });

            it('should respond the error message as text', async () =>
            {
                const response = await workerServer().provide({ filename: 'not-found' });

                expect(response).toEqual({ result: ERRORS.NOT_FOUND.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.NOT_FOUND });
            });

            it('should map errors to their status codes', async () =>
            {
                const server = workerServer();

                const badRequest = await server.provide({ filename: 'bad-request' });
                const forbidden = await server.provide({ filename: 'forbidden' });
                const notFound = await server.provide({ filename: 'not-found' });
                const notImplemented = await server.provide({ filename: 'not-implemented' });
                const paymentRequired = await server.provide({ filename: 'payment-required' });
                const serviceUnavailable = await server.provide({ filename: 'service-unavailable' });
                const teapot = await server.provide({ filename: 'teapot' });
                const unauthorized = await server.provide({ filename: 'unauthorized' });
                const generic = await server.provide({ filename: 'generic' });

                expect(badRequest).toEqual({ result: ERRORS.BAD_REQUEST.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
                expect(forbidden).toEqual({ result: ERRORS.FORBIDDEN.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.FORBIDDEN });
                expect(notFound).toEqual({ result: ERRORS.NOT_FOUND.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.NOT_FOUND });
                expect(notImplemented).toEqual({ result: ERRORS.NOT_IMPLEMENTED.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.NOT_IMPLEMENTED });
                expect(paymentRequired).toEqual({ result: ERRORS.PAYMENT_REQUIRED.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.PAYMENT_REQUIRED });
                expect(serviceUnavailable).toEqual({ result: ERRORS.SERVICE_UNAVAILABLE.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVICE_UNAVAILABLE });
                expect(teapot).toEqual({ result: ERRORS.TEAPOT.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.TEAPOT });
                expect(unauthorized).toEqual({ result: ERRORS.UNAUTHORIZED.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.UNAUTHORIZED });
                expect(generic).toEqual({ result: ERRORS.GENERIC.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
            });

            it('should respond a thrown non-error as text with a server error status', async () =>
            {
                const response = await workerServer().provide({ filename: 'non-error' });

                expect(response).toEqual({ result: 'Non error', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
            });
        });

        describe('.run(runRequest)', () =>
        {
            it('should run a procedure through the middleware', async () =>
            {
                const response = await workerServer().run(RUN_REQUESTS.GREET);

                expect(response.result).toBe('Hello Jitar');
                expect(response.contentType).toBe(ContentTypes.TEXT);
                expect(response.headers[VALUES.MIDDLEWARE_HEADER]).toBe('true');
                expect(response.status).toBe(StatusCodes.OK);
            });

            it('should determine the content type of the result', async () =>
            {
                const server = workerServer();

                const booleanResponse = await server.run(RUN_REQUESTS.BOOLEAN);
                const numberResponse = await server.run(RUN_REQUESTS.NUMBER);
                const objectResponse = await server.run(RUN_REQUESTS.OBJECT);
                const nullResponse = await server.run(RUN_REQUESTS.NULL);
                const undefinedResponse = await server.run(RUN_REQUESTS.UNDEFINED);

                expect(booleanResponse.contentType).toBe(ContentTypes.BOOLEAN);
                expect(numberResponse.contentType).toBe(ContentTypes.NUMBER);
                expect(objectResponse.contentType).toBe(ContentTypes.JSON);
                expect(objectResponse.result).toEqual({ name: 'Jitar' });
                expect(nullResponse.contentType).toBe(ContentTypes.NULL);
                expect(undefinedResponse.contentType).toBe(ContentTypes.UNDEFINED);
            });

            it('should respond the message of an error result as text', async () =>
            {
                const response = await workerServer().run(RUN_REQUESTS.TEAPOT);

                expect(response).toEqual({ result: ERRORS.TEAPOT.message, contentType: ContentTypes.TEXT, headers: { [VALUES.MIDDLEWARE_HEADER]: 'true' }, status: StatusCodes.TEAPOT });
            });

            it('should map the headers to strings and skip undefined values', async () =>
            {
                const response = await workerServer().run(RUN_REQUESTS.GREET_WITH_UNTYPED_HEADERS);

                const request = MIDDLEWARES.MEMORY.lastRequest as Request;

                expect(response.status).toBe(StatusCodes.OK);
                expect(request.getHeader('x-number')).toBe('1');
                expect(request.hasHeader('x-undefined')).toBeFalsy();
            });

            it('should respond bad request for a missing procedure name', async () =>
            {
                const response = await workerServer().run(RUN_REQUESTS.MISSING_NAME);

                expect(response).toEqual({ result: new MissingProcedureName().message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });

            it('should respond bad request for a procedure name with a path traversal', async () =>
            {
                const response = await workerServer().run(RUN_REQUESTS.PATH_TRAVERSAL);

                expect(response).toEqual({ result: new InvalidProcedureName('../greet').message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });

            it('should respond bad request for an invalid version', async () =>
            {
                const response = await workerServer().run(RUN_REQUESTS.GREET_WITH_INVALID_VERSION);

                expect(response).toEqual({ result: new InvalidVersionNumber('invalid').message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });
        });

        describe('.runInternal(request)', () =>
        {
            it('should run a procedure without the middleware', async () =>
            {
                const args = new Map().set('name', 'Jitar');
                const request = new Request('greet', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

                const response = await workerServer().runInternal(request);

                expect(response.result).toBe('Hello Jitar');
                expect(response.hasHeader(VALUES.MIDDLEWARE_HEADER)).toBeFalsy();
            });
        });

        describe('.addWorker(addRequest)', () =>
        {
            it('should respond bad request when the server has no local gateway', async () =>
            {
                const response = await workerServer().addWorker(ADD_WORKER_REQUESTS.GENERAL);

                expect(response).toEqual({ result: new LocalGatewayNotAvailable().message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });
        });

        describe('.reportWorker(reportRequest)', () =>
        {
            it('should respond bad request when the server has no local gateway', async () =>
            {
                const response = await workerServer().reportWorker(REPORT_WORKER_REQUESTS.UNKNOWN);

                expect(response).toEqual({ result: new LocalGatewayNotAvailable().message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });
        });

        describe('.removeWorker(removeRequest)', () =>
        {
            it('should respond bad request when the server has no local gateway', async () =>
            {
                const response = await workerServer().removeWorker(REMOVE_WORKER_REQUESTS.UNKNOWN);

                expect(response).toEqual({ result: new LocalGatewayNotAvailable().message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });
        });
    });

    describe('gateway server', () =>
    {
        const gatewayServer = useStartedServer(SERVERS.GATEWAY, true);

        describe('.getTrustKey()', () =>
        {
            it('should not provide a trust key when the proxy has none', () =>
            {
                const trustKey = gatewayServer().getTrustKey();

                expect(trustKey).toBeUndefined();
            });
        });

        describe('.addWorker(addRequest)', () =>
        {
            it('should add a worker to a local gateway', async () =>
            {
                const response = await gatewayServer().addWorker(ADD_WORKER_REQUESTS.GENERAL);

                expect(response.result).toEqual({ id: expect.any(String) });
                expect(response.contentType).toBe(ContentTypes.JSON);
                expect(response.status).toBe(StatusCodes.OK);
            });
        });

        describe('.reportWorker(reportRequest)', () =>
        {
            it('should report the state of a known worker', async () =>
            {
                const addResponse = await gatewayServer().addWorker(ADD_WORKER_REQUESTS.GENERAL);
                const { id } = addResponse.result as { id: string };

                const response = await gatewayServer().reportWorker({ id, state: 'available' });

                expect(response).toEqual({ result: undefined, contentType: ContentTypes.UNDEFINED, headers: {}, status: StatusCodes.OK });
            });

            it('should respond bad request for an invalid state', async () =>
            {
                const response = await gatewayServer().reportWorker(REPORT_WORKER_REQUESTS.INVALID_STATE);

                expect(response).toEqual({ result: new InvalidWorkerState('invalid').message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
            });
        });

        describe('.removeWorker(removeRequest)', () =>
        {
            it('should remove a known worker', async () =>
            {
                const addResponse = await gatewayServer().addWorker(ADD_WORKER_REQUESTS.GENERAL);
                const { id } = addResponse.result as { id: string };

                const response = await gatewayServer().removeWorker({ id });

                expect(response).toEqual({ result: undefined, contentType: ContentTypes.UNDEFINED, headers: {}, status: StatusCodes.OK });
            });
        });
    });

    describe('protected gateway server', () =>
    {
        const protectedGatewayServer = useStartedServer(SERVERS.PROTECTED_GATEWAY, true);

        describe('.addWorker(addRequest)', () =>
        {
            it('should add a worker with a valid trust key to a protected gateway', async () =>
            {
                const response = await protectedGatewayServer().addWorker(ADD_WORKER_REQUESTS.TRUSTED);

                expect(response.result).toEqual({ id: expect.any(String) });
                expect(response.status).toBe(StatusCodes.OK);
            });

            it('should respond unauthorized for an invalid trust key to a protected gateway', async () =>
            {
                const response = await protectedGatewayServer().addWorker(ADD_WORKER_REQUESTS.UNTRUSTED);

                expect(response).toEqual({ result: 'Invalid trust key', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.UNAUTHORIZED });
            });
        });

        describe('.reportWorker(reportRequest)', () =>
        {
            it('should report the state of a known worker with a valid trust key to a protected gateway', async () =>
            {
                const addResponse = await protectedGatewayServer().addWorker(ADD_WORKER_REQUESTS.TRUSTED);
                const { id } = addResponse.result as { id: string };

                const response = await protectedGatewayServer().reportWorker({ id, state: 'available', trustKey: VALUES.TRUST_KEY });

                expect(response).toEqual({ result: undefined, contentType: ContentTypes.UNDEFINED, headers: {}, status: StatusCodes.OK });
            });

            it('should respond unauthorized for a missing trust key to a protected gateway', async () =>
            {
                const response = await protectedGatewayServer().reportWorker(REPORT_WORKER_REQUESTS.UNKNOWN);

                expect(response).toEqual({ result: 'Invalid trust key', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.UNAUTHORIZED });
            });
        });

        describe('.removeWorker(removeRequest)', () =>
        {
            it('should remove a known worker with a valid trust key from a protected gateway', async () =>
            {
                const addResponse = await protectedGatewayServer().addWorker(ADD_WORKER_REQUESTS.TRUSTED);
                const { id } = addResponse.result as { id: string };

                const response = await protectedGatewayServer().removeWorker({ id, trustKey: VALUES.TRUST_KEY });

                expect(response).toEqual({ result: undefined, contentType: ContentTypes.UNDEFINED, headers: {}, status: StatusCodes.OK });
            });

            it('should respond unauthorized for an invalid trust key to a protected gateway', async () =>
            {
                const response = await protectedGatewayServer().removeWorker(REMOVE_WORKER_REQUESTS.UNTRUSTED);

                expect(response).toEqual({ result: 'Invalid trust key', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.UNAUTHORIZED });
            });
        });
    });

    describe('logging worker server', () =>
    {
        const loggingWorkerServer = useStartedServer(SERVERS.LOGGING_WORKER);

        beforeEach(() =>
        {
            WRITERS.MEMORY.clear();
        });

        describe('.provide(provideRequest)', () =>
        {
            it('should log a failure as a warning', async () =>
            {
                await loggingWorkerServer().provide({ filename: 'not-found' });

                const message = WRITERS.MEMORY.messages.at(-1);

                expect(message).toContain(`[WARN] Failed to provide file: not-found (${ERRORS.NOT_FOUND.message})`);
            });
        });

        describe('.run(runRequest)', () =>
        {
            it('should log a failure as an error', async () =>
            {
                await loggingWorkerServer().run(RUN_REQUESTS.PATH_TRAVERSAL);

                const message = WRITERS.MEMORY.messages.at(-1);

                expect(message).toContain(`[ERROR] Failed run request: ../greet (${new InvalidProcedureName('../greet').message})`);
            });

            it('should log a successful run as info', async () =>
            {
                await loggingWorkerServer().run(RUN_REQUESTS.GREET);

                const message = WRITERS.MEMORY.messages.at(-1);

                expect(message).toContain('[INFO] Ran request: greet');
            });

            it('should log a procedure error as an error with its stack', async () =>
            {
                await loggingWorkerServer().run(RUN_REQUESTS.FAILING);

                const message = WRITERS.MEMORY.messages.at(-1);

                expect(message).toContain(`[ERROR] Failed run request: failing (${ERRORS.RUN.message})`);
                expect(message).toContain(ERRORS.RUN.stack);
            });

            it('should log a serialized procedure error as an error with its status', async () =>
            {
                await loggingWorkerServer().run(RUN_REQUESTS.FAILING_SERIALIZED);

                const message = WRITERS.MEMORY.messages.at(-1);

                expect(message).toContain('[ERROR] Failed run request: failing (status 500)');
            });

            it('should log a procedure client error as debug without its stack', async () =>
            {
                await loggingWorkerServer().run(RUN_REQUESTS.TEAPOT);

                const message = WRITERS.MEMORY.messages.at(-1);

                expect(message).toContain(`[DEBUG] Failed run request: teapot (${ERRORS.TEAPOT.message})`);
                expect(message).not.toContain(ERRORS.TEAPOT.stack);
            });
        });
    });

    describe('health failing server', () =>
    {
        const healthFailingServer = useStartedServer(SERVERS.HEALTH_FAILING);

        beforeAll(() =>
        {
            PROVIDERS.HEALTH_FAILING.becomeUnhealthy();
        });

        describe('.getHealth()', () =>
        {
            it('should respond an error when getting the health fails', async () =>
            {
                const response = await healthFailingServer().getHealth();

                expect(response).toEqual({ result: ERRORS.HEALTH.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
            });
        });

        describe('.isHealthy()', () =>
        {
            it('should respond an error when getting the health status fails', async () =>
            {
                const response = await healthFailingServer().isHealthy();

                expect(response).toEqual({ result: ERRORS.HEALTH.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
            });
        });
    });
});
