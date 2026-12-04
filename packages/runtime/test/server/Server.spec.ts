
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { Request, RunModes, StatusCodes, Version } from '@jitar/execution';
import { ModuleNotLoaded } from '@jitar/sourcing';

import ContentTypes from '../../src/server/definitions/ContentTypes';
import StartingServerFailed from '../../src/server/errors/StartingServerFailed';
import StoppingServerFailed from '../../src/server/errors/StoppingServerFailed';

import { ERRORS, FILES, SERVERS, SOURCING_MANAGERS, VALUES, MIDDLEWARES } from './fixtures';

const workerServer = SERVERS.WORKER;
const gatewayServer = SERVERS.GATEWAY;
const healthFailingServer = SERVERS.HEALTH_FAILING;
const resourcesFailingServer = SERVERS.RESOURCES_FAILING;

function createRunRequest(fqn: string, args: Record<string, unknown> = {}, headers: Record<string, string> = {}, version?: string)
{
    return { fqn, version, args, headers, mode: RunModes.NORMAL };
}

describe('server/Server', () =>
{
    beforeAll(async () =>
    {
        await Promise.all([workerServer.start(), gatewayServer.start()]);
    });

    afterAll(async () =>
    {
        await Promise.all([workerServer.stop(), gatewayServer.stop()]);
    });

    describe('.start()', () =>
    {
        // Successful starting is already done in the beforeAll

        it('should throw when the set up fails', async () =>
        {
            const promise = resourcesFailingServer.start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(new ModuleNotLoaded('unknown.js', undefined)));
        });

        it('should roll back and run the tear down scripts when the proxy fails to start', async () =>
        {
            const promise = SERVERS.PROXY_START_FAILING.start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(ERRORS.START));
            await expect(promise).rejects.toHaveProperty('cause', ERRORS.START);
            expect(SOURCING_MANAGERS.START_ROLLBACK.imported).toEqual(['setUp.js', 'tearDown.js']);
        });

        it('should not run the tear down scripts when a set up script fails', async () =>
        {
            const promise = SERVERS.SET_UP_FAILING.start();

            await expect(promise).rejects.toEqual(new StartingServerFailed(new ModuleNotLoaded('unknown.js', undefined)));
            expect(SOURCING_MANAGERS.SET_UP_FAILING.imported).toEqual(['unknown.js']);
        });
    });

    describe('.stop()', () =>
    {
        // Successful stopping is already done in the afterAll

        it('should throw when the tear down fails', async () =>
        {
            const promise = resourcesFailingServer.stop();

            await expect(promise).rejects.toEqual(new StoppingServerFailed(new ModuleNotLoaded('unknown.js', undefined)));
        });
    });

    describe('.getTrustKey()', () =>
    {
        it('should provide the trust key of the proxy', () =>
        {
            const trustKey = workerServer.getTrustKey();

            expect(trustKey).toBe(VALUES.TRUST_KEY);
        });

        it('should not provide a trust key when the proxy has none', () =>
        {
            const trustKey = gatewayServer.getTrustKey();

            expect(trustKey).toBeUndefined();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should respond the health as json', async () =>
        {
            const response = await workerServer.getHealth();

            expect(response).toEqual({ result: { provider: true }, contentType: ContentTypes.JSON, headers: {}, status: StatusCodes.OK });
        });

        it('should respond an error when getting the health fails', async () =>
        {
            const response = await healthFailingServer.getHealth();

            expect(response).toEqual({ result: ERRORS.HEALTH.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should respond the health status as boolean', async () =>
        {
            const response = await workerServer.isHealthy();

            expect(response).toEqual({ result: true, contentType: ContentTypes.BOOLEAN, headers: {}, status: StatusCodes.OK });
        });

        it('should respond an error when getting the health status fails', async () =>
        {
            const response = await healthFailingServer.isHealthy();

            expect(response).toEqual({ result: ERRORS.HEALTH.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
        });
    });

    describe('.provide(provideRequest)', () =>
    {
        it('should respond the content and type of the file', async () =>
        {
            const response = await workerServer.provide({ filename: 'index.html' });

            expect(response).toEqual({ result: FILES.INDEX.content, contentType: FILES.INDEX.type, headers: {}, status: StatusCodes.OK });
        });

        it('should respond the error message as text', async () =>
        {
            const response = await workerServer.provide({ filename: 'not-found' });

            expect(response).toEqual({ result: ERRORS.NOT_FOUND.message, contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.NOT_FOUND });
        });

        it('should map errors to their status codes', async () =>
        {
            const badRequest = await workerServer.provide({ filename: 'bad-request' });
            const forbidden = await workerServer.provide({ filename: 'forbidden' });
            const notFound = await workerServer.provide({ filename: 'not-found' });
            const notImplemented = await workerServer.provide({ filename: 'not-implemented' });
            const paymentRequired = await workerServer.provide({ filename: 'payment-required' });
            const teapot = await workerServer.provide({ filename: 'teapot' });
            const unauthorized = await workerServer.provide({ filename: 'unauthorized' });
            const generic = await workerServer.provide({ filename: 'generic' });

            expect(badRequest.status).toBe(StatusCodes.BAD_REQUEST);
            expect(forbidden.status).toBe(StatusCodes.FORBIDDEN);
            expect(notFound.status).toBe(StatusCodes.NOT_FOUND);
            expect(notImplemented.status).toBe(StatusCodes.NOT_IMPLEMENTED);
            expect(paymentRequired.status).toBe(StatusCodes.PAYMENT_REQUIRED);
            expect(teapot.status).toBe(StatusCodes.TEAPOT);
            expect(unauthorized.status).toBe(StatusCodes.UNAUTHORIZED);
            expect(generic.status).toBe(StatusCodes.SERVER_ERROR);
        });

        it('should respond a thrown non-error as text with a server error status', async () =>
        {
            const response = await workerServer.provide({ filename: 'non-error' });

            expect(response).toEqual({ result: 'Non error', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.SERVER_ERROR });
        });
    });

    describe('.run(runRequest)', () =>
    {
        it('should run a procedure through the middleware', async () =>
        {
            const runRequest = createRunRequest('greet', { name: 'Jitar' });

            const response = await workerServer.run(runRequest);

            expect(response.result).toBe('Hello Jitar');
            expect(response.contentType).toBe(ContentTypes.TEXT);
            expect(response.headers[VALUES.MIDDLEWARE_HEADER]).toBe('true');
            expect(response.status).toBe(StatusCodes.OK);
        });

        it('should determine the content type of the result', async () =>
        {
            const booleanResponse = await workerServer.run(createRunRequest('boolean'));
            const numberResponse = await workerServer.run(createRunRequest('number'));
            const objectResponse = await workerServer.run(createRunRequest('object'));
            const nullResponse = await workerServer.run(createRunRequest('null'));
            const undefinedResponse = await workerServer.run(createRunRequest('undefined'));

            expect(booleanResponse.contentType).toBe(ContentTypes.BOOLEAN);
            expect(numberResponse.contentType).toBe(ContentTypes.NUMBER);
            expect(objectResponse.contentType).toBe(ContentTypes.JSON);
            expect(objectResponse.result).toEqual({ name: 'Jitar' });
            expect(nullResponse.contentType).toBe(ContentTypes.NULL);
            expect(undefinedResponse.contentType).toBe(ContentTypes.UNDEFINED);
        });

        it('should respond the message of an error result as text', async () =>
        {
            const runRequest = createRunRequest('teapot');

            const response = await workerServer.run(runRequest);

            expect(response.result).toBe(ERRORS.TEAPOT.message);
            expect(response.contentType).toBe(ContentTypes.TEXT);
        });

        it('should map the headers to strings and skip undefined values', async () =>
        {
            const headers = { 'x-number': 1, 'x-undefined': undefined } as unknown as Record<string, string>;
            const runRequest = createRunRequest('greet', { name: 'Jitar' }, headers);

            const response = await workerServer.run(runRequest);

            const request = MIDDLEWARES.MEMORY.lastRequest as Request;
            expect(response.status).toBe(StatusCodes.OK);
            expect(request.getHeader('x-number')).toBe('1');
            expect(request.hasHeader('x-undefined')).toBeFalsy();
        });

        it('should respond bad request for a missing procedure name', async () =>
        {
            const runRequest = createRunRequest('');

            const response = await workerServer.run(runRequest);

            expect(response).toEqual({ result: 'Missing procedure name', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
        });

        it('should respond bad request for a procedure name with a path traversal', async () =>
        {
            const runRequest = createRunRequest('../greet');

            const response = await workerServer.run(runRequest);

            expect(response).toEqual({ result: 'Invalid procedure name', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
        });

        it('should respond bad request for an invalid version', async () =>
        {
            const runRequest = createRunRequest('greet', { name: 'Jitar' }, {}, 'invalid');

            const response = await workerServer.run(runRequest);

            expect(response.status).toBe(StatusCodes.BAD_REQUEST);
        });
    });

    describe('.runInternal(request)', () =>
    {
        it('should run a procedure without the middleware', async () =>
        {
            const args = new Map().set('name', 'Jitar');
            const request = new Request('greet', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await workerServer.runInternal(request);

            expect(response.result).toBe('Hello Jitar');
            expect(response.hasHeader(VALUES.MIDDLEWARE_HEADER)).toBeFalsy();
        });
    });

    describe('.addWorker(addRequest)', () =>
    {
        it('should add a worker to a local gateway', async () =>
        {
            const addRequest = { url: VALUES.WORKER_URL, procedureNames: ['remote'] };

            const response = await gatewayServer.addWorker(addRequest);

            expect(response.result).toEqual({ id: expect.any(String) });
            expect(response.contentType).toBe(ContentTypes.JSON);
            expect(response.status).toBe(StatusCodes.OK);
        });

        it('should respond bad request when the server has no local gateway', async () =>
        {
            const addRequest = { url: VALUES.WORKER_URL, procedureNames: ['remote'] };

            const response = await workerServer.addWorker(addRequest);

            expect(response).toEqual({ result: 'Worker management requires a local gateway', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
        });
    });

    describe('.reportWorker(reportRequest)', () =>
    {
        it('should report the state of a known worker', async () =>
        {
            const addResponse = await gatewayServer.addWorker({ url: VALUES.WORKER_URL, procedureNames: ['remote'] });
            const { id } = addResponse.result as { id: string };

            const response = await gatewayServer.reportWorker({ id, state: 'available' });

            expect(response).toEqual({ result: undefined, contentType: ContentTypes.UNDEFINED, headers: {}, status: StatusCodes.OK });
        });

        it('should respond bad request for an invalid state', async () =>
        {
            const response = await gatewayServer.reportWorker({ id: 'unknown', state: 'invalid' });

            expect(response).toEqual({ result: 'Invalid state value', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
        });

        it('should respond bad request when the server has no local gateway', async () =>
        {
            const response = await workerServer.reportWorker({ id: 'unknown', state: 'available' });

            expect(response).toEqual({ result: 'Worker management requires a local gateway', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
        });
    });

    describe('.removeWorker(removeRequest)', () =>
    {
        it('should remove a known worker', async () =>
        {
            const addResponse = await gatewayServer.addWorker({ url: VALUES.WORKER_URL, procedureNames: ['remote'] });
            const { id } = addResponse.result as { id: string };

            const response = await gatewayServer.removeWorker({ id });

            expect(response).toEqual({ result: undefined, contentType: ContentTypes.UNDEFINED, headers: {}, status: StatusCodes.OK });
        });

        it('should respond bad request when the server has no local gateway', async () =>
        {
            const response = await workerServer.removeWorker({ id: 'unknown' });

            expect(response).toEqual({ result: 'Worker management requires a local gateway', contentType: ContentTypes.TEXT, headers: {}, status: StatusCodes.BAD_REQUEST });
        });
    });
});
