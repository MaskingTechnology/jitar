
import { describe, expect, it } from 'vitest';

import { NotFound, ServerError } from '@jitar/errors';

import InvalidHealth from '../src/errors/InvalidHealth';
import InvalidWorkerId from '../src/errors/InvalidWorkerId';

import { HTTP_REMOTES, REQUESTS, VALUES, httpClient } from './fixtures';

const defaultRemote = HTTP_REMOTES.DEFAULT;

describe('HttpRemote', () =>
{
    // The connect and disconnect methods are not tested, because they do nothing

    describe('.provide(filename)', () =>
    {
        it('should provide a file with the content type of the response', async () =>
        {
            const file = await defaultRemote.provide(VALUES.FILENAMES.WITH_CONTENT_TYPE);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/${VALUES.FILENAMES.WITH_CONTENT_TYPE}`);
            expect(httpClient.lastOptions).toEqual({ method: 'GET' });
            expect(file.path).toBe(VALUES.FILENAMES.WITH_CONTENT_TYPE);
            expect(file.type).toBe(VALUES.CONTENT_TYPES.HTML);
            expect(file.content.toString()).toBe('<html></html>');
        });

        it('should provide a file with the default content type when the response has none', async () =>
        {
            const file = await defaultRemote.provide(VALUES.FILENAMES.WITHOUT_CONTENT_TYPE);

            expect(file.path).toBe(VALUES.FILENAMES.WITHOUT_CONTENT_TYPE);
            expect(file.type).toBe(VALUES.CONTENT_TYPES.STREAM);
            expect(file.content).toHaveLength(64);
        });

        it('should provide a file with the parameters of its content type', async () =>
        {
            const file = await defaultRemote.provide(VALUES.FILENAMES.WITH_CHARSET);

            expect(file.type).toBe(VALUES.CONTENT_TYPES.HTML_WITH_CHARSET);
        });

        it('should provide a file with the default content type when the response has an invalid one', async () =>
        {
            const file = await defaultRemote.provide(VALUES.FILENAMES.INVALID_CONTENT_TYPE);

            expect(file.type).toBe(VALUES.CONTENT_TYPES.STREAM);
            expect(file.content.toString()).toBe('invalid');
        });

        it('should request a file with special characters by its encoded path', async () =>
        {
            const file = await defaultRemote.provide(VALUES.FILENAMES.SPECIAL_CHARACTERS);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/${VALUES.FILENAMES.SPECIAL_CHARACTERS_ENCODED}`);
            expect(file.path).toBe(VALUES.FILENAMES.SPECIAL_CHARACTERS);
            expect(file.content.toString()).toBe('special');
        });

        it('should throw the error matching the status of a failed response', async () =>
        {
            const promise = defaultRemote.provide(VALUES.FILENAMES.NON_EXISTING);

            await expect(promise).rejects.toEqual(new NotFound(VALUES.MESSAGES.NOT_FOUND));
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should return true when the remote is healthy', async () =>
        {
            const healthy = await defaultRemote.isHealthy();

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/health/status`);
            expect(healthy).toBe(true);
        });

        it('should return false when the remote is unhealthy', async () =>
        {
            const healthy = await HTTP_REMOTES.UNHEALTHY.isHealthy();

            expect(healthy).toBe(false);
        });

        it('should throw the error matching the status of a failed response', async () =>
        {
            const promise = HTTP_REMOTES.FAILING.isHealthy();

            await expect(promise).rejects.toEqual(new ServerError(VALUES.MESSAGES.SERVER_ERROR));
        });
    });

    describe('.getHealth()', () =>
    {
        it('should return the health status per health check', async () =>
        {
            const health = await defaultRemote.getHealth();

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/health`);
            expect(health).toEqual(new Map([['database', true], ['filestore', false]]));
        });

        it('should throw the error matching the status of a failed response', async () =>
        {
            const promise = HTTP_REMOTES.FAILING.getHealth();

            await expect(promise).rejects.toEqual(new ServerError(VALUES.MESSAGES.SERVER_ERROR));
        });

        it('should throw an invalid health error when a health status is not a boolean', async () =>
        {
            const promise = HTTP_REMOTES.NON_BOOLEAN_HEALTH.getHealth();

            await expect(promise).rejects.toEqual(new InvalidHealth());
        });

        it('should throw an invalid health error when the response is not a json object', async () =>
        {
            const promise = HTTP_REMOTES.NON_OBJECT_HEALTH.getHealth();

            await expect(promise).rejects.toEqual(new InvalidHealth());
        });

        it('should throw an invalid health error when the json is malformed', async () =>
        {
            const promise = HTTP_REMOTES.MALFORMED_JSON_HEALTH.getHealth();

            await expect(promise).rejects.toEqual(new InvalidHealth());
        });
    });

    describe('.addWorker(url, procedureNames, trustKey)', () =>
    {
        it('should send the worker registration and return the worker id', async () =>
        {
            const { URL, PROCEDURE_NAMES, TRUST_KEY } = VALUES.WORKER;

            const id = await defaultRemote.addWorker(URL, PROCEDURE_NAMES, TRUST_KEY);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/workers`);
            expect(httpClient.lastOptions).toEqual({
                method: 'POST',
                headers: { 'content-type': 'application/json', 'x-jitar-trust-key': TRUST_KEY },
                body: JSON.stringify({ url: URL, procedureNames: PROCEDURE_NAMES })
            });
            expect(id).toBe(VALUES.WORKER.ID);
        });

        it('should send no trust key header without a trust key', async () =>
        {
            const { URL, PROCEDURE_NAMES } = VALUES.WORKER;

            await defaultRemote.addWorker(URL, PROCEDURE_NAMES);

            expect(httpClient.lastOptions).toEqual({
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ url: URL, procedureNames: PROCEDURE_NAMES })
            });
        });

        it('should throw an invalid worker id error when the response has no valid id', async () =>
        {
            const promise = HTTP_REMOTES.INVALID_WORKER_ID.addWorker(VALUES.WORKER.URL, []);

            await expect(promise).rejects.toEqual(new InvalidWorkerId(null));
        });

        it('should throw an invalid worker id error when the response is not a json object', async () =>
        {
            const promise = HTTP_REMOTES.NON_JSON_WORKER_ID.addWorker(VALUES.WORKER.URL, []);

            await expect(promise).rejects.toEqual(new InvalidWorkerId(undefined));
        });

        it('should throw an invalid worker id error when the response has no body', async () =>
        {
            const promise = HTTP_REMOTES.EMPTY_BODY_WORKER_ID.addWorker(VALUES.WORKER.URL, []);

            await expect(promise).rejects.toEqual(new InvalidWorkerId(undefined));
        });

        it('should throw an invalid worker id error when the json is malformed', async () =>
        {
            const promise = HTTP_REMOTES.MALFORMED_JSON_WORKER_ID.addWorker(VALUES.WORKER.URL, []);

            await expect(promise).rejects.toEqual(new InvalidWorkerId(undefined));
        });
    });

    describe('.reportWorker(id, state, trustKey)', () =>
    {
        it('should send the state with the trust key in a header', async () =>
        {
            await defaultRemote.reportWorker(VALUES.WORKER.ID, VALUES.WORKER.STATE, VALUES.WORKER.TRUST_KEY);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/workers/${VALUES.WORKER.ID}/report`);
            expect(httpClient.lastOptions).toEqual({
                method: 'POST',
                headers: { 'content-type': 'application/json', 'x-jitar-trust-key': VALUES.WORKER.TRUST_KEY },
                body: JSON.stringify({ state: VALUES.WORKER.STATE })
            });
        });

        it('should not send a trust key header without a trust key', async () =>
        {
            await defaultRemote.reportWorker(VALUES.WORKER.ID, VALUES.WORKER.STATE);

            expect(httpClient.lastOptions?.headers).toEqual({ 'content-type': 'application/json' });
        });

        it('should report a worker with special characters in its id by its encoded id', async () =>
        {
            await defaultRemote.reportWorker(VALUES.WORKER.SPECIAL_CHARACTERS_ID, VALUES.WORKER.STATE);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/workers/${VALUES.WORKER.SPECIAL_CHARACTERS_ID_ENCODED}/report`);
        });
    });

    describe('.removeWorker(id, trustKey)', () =>
    {
        it('should send the removal with the trust key in a header', async () =>
        {
            await defaultRemote.removeWorker(VALUES.WORKER.ID, VALUES.WORKER.TRUST_KEY);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/workers/${VALUES.WORKER.ID}`);
            expect(httpClient.lastOptions).toEqual({
                method: 'DELETE',
                headers: { 'content-type': 'application/json', 'x-jitar-trust-key': VALUES.WORKER.TRUST_KEY }
            });
        });

        it('should not send a trust key header without a trust key', async () =>
        {
            await defaultRemote.removeWorker(VALUES.WORKER.ID);

            expect(httpClient.lastOptions?.headers).toEqual({ 'content-type': 'application/json' });
        });

        it('should remove a worker with special characters in its id by its encoded id', async () =>
        {
            await defaultRemote.removeWorker(VALUES.WORKER.SPECIAL_CHARACTERS_ID);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/workers/${VALUES.WORKER.SPECIAL_CHARACTERS_ID_ENCODED}`);
        });
    });

    describe('.run(request)', () =>
    {
        it('should send the arguments, headers and version of the request', async () =>
        {
            await defaultRemote.run(REQUESTS.TEXT);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/rpc/text`);
            expect(httpClient.lastOptions).toEqual({
                method: 'POST',
                redirect: 'manual',
                headers: { 'content-type': 'application/json', 'x-jitar-procedure-version': '1.2.3' },
                body: JSON.stringify({ name: 'John' })
            });
        });

        it('should run a procedure with special characters in its fqn by its encoded fqn', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.SPECIAL_CHARACTERS);

            expect(httpClient.lastUrl).toBe(`${VALUES.REMOTE_URLS.DEFAULT}/rpc/${VALUES.FQNS.SPECIAL_CHARACTERS_ENCODED}`);
            expect(response.result).toBe('special');
        });

        it('should send a json content type without changing the request', async () =>
        {
            const request = REQUESTS.WITH_CONTENT_TYPE;

            await defaultRemote.run(request);

            const sentHeaders = httpClient.lastOptions?.headers as Record<string, string>;

            expect(sentHeaders['content-type']).toBe('application/json');
            expect(request.getHeader('content-type')).toBe('text/plain');
        });

        it('should return a text result', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.TEXT);

            expect(response.status).toBe(200);
            expect(response.result).toBe('Hello, John!');
        });

        it('should return a json result', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.JSON);

            expect(response.result).toEqual({ name: 'John' });
        });

        it('should return a boolean result', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.BOOLEAN);

            expect(response.result).toBe(true);
        });

        it('should return a number result', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.NUMBER);

            expect(response.result).toBe(42);
        });

        it('should return a null result', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.NULL);

            expect(response.result).toBeNull();
        });

        it('should return an undefined result', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.UNDEFINED);

            expect(response.result).toBeUndefined();
        });

        it('should prefer the jitar content type over the content type', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.JITAR_CONTENT_TYPE);

            expect(response.result).toEqual({ name: 'John' });
        });

        it('should ignore the parameters of the content type', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.JSON_WITH_CHARSET);

            expect(response.result).toEqual({ name: 'John' });
        });

        it('should return a text result for a content type that only looks like a known one', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.LOOK_ALIKE);

            expect(response.result).toBe('{ "name": "John" }');
        });

        it('should return the headers of the result without the transport headers', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.TRANSPORT_HEADERS);

            expect(response.result).toEqual({ name: 'John' });
            expect(response.headers).toEqual(new Map([['cache-control', 'no-store']]));
        });

        it('should return the status and headers of a redirect', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.REDIRECT);

            expect(response.status).toBe(302);
            expect(response.headers.get('location')).toBe(VALUES.REDIRECT_LOCATION);
        });

        it('should return the status of a failed response instead of throwing', async () =>
        {
            const response = await defaultRemote.run(REQUESTS.BAD_REQUEST);

            expect(response.status).toBe(400);
            expect(response.result).toBe(VALUES.MESSAGES.BAD_REQUEST);
        });
    });
});
