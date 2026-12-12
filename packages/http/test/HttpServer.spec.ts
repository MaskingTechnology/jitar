
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { RunModes } from '@jitar/execution';

import HttpServer from '../src/HttpServer';

import RestartingHttpServerNotSupported from '../src/errors/RestartingHttpServerNotSupported';
import StartingHttpServerFailed from '../src/errors/StartingHttpServerFailed';
import StoppingHttpServerFailed from '../src/errors/StoppingHttpServerFailed';

import { HTTP_SERVERS, MEMORY_SERVERS, MemoryServer, VALUES } from './fixtures';

const defaultServer = HTTP_SERVERS.DEFAULT;
const unproxiedServer = HTTP_SERVERS.UNPROXIED;
const cacheControlledServer = HTTP_SERVERS.CACHE_CONTROLLED;

const defaultMemoryServer = MEMORY_SERVERS.DEFAULT;
const unproxiedMemoryServer = MEMORY_SERVERS.UNPROXIED;

const defaultUrl = VALUES.SERVER_URLS.DEFAULT;
const unproxiedUrl = VALUES.SERVER_URLS.UNPROXIED;
const cacheControlledUrl = VALUES.SERVER_URLS.CACHE_CONTROLLED;

const JSON_HEADERS = { 'content-type': 'application/json' };

describe('HttpServer', () =>
{
    beforeAll(async () =>
    {
        await Promise.all([defaultServer.start(), unproxiedServer.start(), cacheControlledServer.start(), HTTP_SERVERS.STOPPABLE.start()]);
    });

    afterAll(async () =>
    {
        await Promise.all([defaultServer.stop(), unproxiedServer.stop(), cacheControlledServer.stop(), HTTP_SERVERS.STARTABLE.stop(), HTTP_SERVERS.CONCURRENT_START.stop()]);
    });

    describe('constructor', () =>
    {
        it('should reject an invalid file cache control', () =>
        {
            const create = () => new HttpServer(new MemoryServer(), { fileCacheControl: VALUES.INVALID_CACHE_CONTROL });

            expect(create).toThrow(expect.objectContaining({ code: 'ERR_INVALID_CHAR' }));
        });

        it('should reject an invalid rpc cache control', () =>
        {
            const create = () => new HttpServer(new MemoryServer(), { rpcCacheControl: VALUES.INVALID_CACHE_CONTROL });

            expect(create).toThrow(expect.objectContaining({ code: 'ERR_INVALID_CHAR' }));
        });
    });

    describe('.start()', () =>
    {
        it('should start the server and listen for requests', async () =>
        {
            await HTTP_SERVERS.STARTABLE.start();

            const response = await fetch(`${VALUES.SERVER_URLS.STARTABLE}/health/status`);

            expect(MEMORY_SERVERS.STARTABLE.started).toBe(true);
            expect(response.status).toBe(200);
        });

        it('should stop the server again and reject when the port is already in use', async () =>
        {
            const promise = HTTP_SERVERS.PORT_IN_USE.start();

            // The message of the cause contains the address the system binds to, so only its code is asserted
            await expect(promise).rejects.toBeInstanceOf(StartingHttpServerFailed);
            await expect(promise).rejects.toMatchObject({ cause: { code: 'EADDRINUSE' } });
            expect(MEMORY_SERVERS.PORT_IN_USE.started).toBe(false);
        });

        it('should reject with the start error when the server also fails to stop again', async () =>
        {
            const promise = HTTP_SERVERS.FAILING_ROLLBACK.start();

            await expect(promise).rejects.toBeInstanceOf(StartingHttpServerFailed);
            await expect(promise).rejects.toMatchObject({ cause: { code: 'EADDRINUSE' } });
        });

        it('should keep listening when started twice', async () =>
        {
            await defaultServer.start();

            const response = await fetch(`${defaultUrl}/health/status`);

            expect(response.status).toBe(200);
        });

        it('should start once when started again while starting', async () =>
        {
            const first = HTTP_SERVERS.CONCURRENT_START.start();
            const second = HTTP_SERVERS.CONCURRENT_START.start();

            await Promise.all([first, second]);

            expect(second).toBe(first);
            expect(MEMORY_SERVERS.CONCURRENT_START.started).toBe(true);
        });

        it('should not listen for requests and reject when the server fails to start', async () =>
        {
            const promise = HTTP_SERVERS.FAILING_START.start();

            await expect(promise).rejects.toEqual(new StartingHttpServerFailed(new Error(VALUES.MESSAGES.START_FAILED)));
            await expect(fetch(`${VALUES.SERVER_URLS.FAILING_START}/health/status`)).rejects.toThrow();
        });

        it('should reject a start after a stop', async () =>
        {
            await HTTP_SERVERS.RESTARTED.start();
            await HTTP_SERVERS.RESTARTED.stop();

            const promise = HTTP_SERVERS.RESTARTED.start();

            await expect(promise).rejects.toEqual(new RestartingHttpServerNotSupported());
            await expect(fetch(`${VALUES.SERVER_URLS.RESTARTED}/health/status`)).rejects.toThrow();
            expect(MEMORY_SERVERS.RESTARTED.started).toBe(false);
        });

        it('should reject a start while stopping', async () =>
        {
            await HTTP_SERVERS.STARTED_WHILE_STOPPING.start();

            const stopping = HTTP_SERVERS.STARTED_WHILE_STOPPING.stop();
            const promise = HTTP_SERVERS.STARTED_WHILE_STOPPING.start();

            await expect(promise).rejects.toEqual(new RestartingHttpServerNotSupported());
            await stopping;

            await expect(fetch(`${VALUES.SERVER_URLS.STARTED_WHILE_STOPPING}/health/status`)).rejects.toThrow();
            expect(MEMORY_SERVERS.STARTED_WHILE_STOPPING.started).toBe(false);
        });
    });

    describe('.stop()', () =>
    {
        // A failing close of the listener is not tested: it only fails when the listener is not running,
        // the http server only keeps a listener that runs, and waiting for the close event never rejects

        it('should stop listening for requests and stop the server', async () =>
        {
            await HTTP_SERVERS.STOPPABLE.stop();

            const promise = fetch(`${VALUES.SERVER_URLS.STOPPABLE}/health/status`);

            expect(MEMORY_SERVERS.STOPPABLE.started).toBe(false);
            await expect(promise).rejects.toThrow();
        });

        it('should do nothing when stopped twice', async () =>
        {
            const promise = HTTP_SERVERS.STOPPABLE.stop();

            await expect(promise).resolves.toBeUndefined();
        });

        it('should stop once when stopped again while stopping', async () =>
        {
            await HTTP_SERVERS.CONCURRENT_STOP.start();

            const first = HTTP_SERVERS.CONCURRENT_STOP.stop();
            const second = HTTP_SERVERS.CONCURRENT_STOP.stop();

            await Promise.all([first, second]);

            expect(second).toBe(first);
            expect(MEMORY_SERVERS.CONCURRENT_STOP.started).toBe(false);
        });

        it('should stop listening for requests and reject when the server fails to stop', async () =>
        {
            await HTTP_SERVERS.FAILING_STOP.start();

            const promise = HTTP_SERVERS.FAILING_STOP.stop();

            await expect(promise).rejects.toEqual(new StoppingHttpServerFailed(new Error(VALUES.MESSAGES.STOP_FAILED)));
            await expect(fetch(`${VALUES.SERVER_URLS.FAILING_STOP}/health/status`)).rejects.toThrow();
        });

        it('should stop listening for requests and stop the server when stopped while starting', async () =>
        {
            const starting = HTTP_SERVERS.SLOW_START.start();

            await HTTP_SERVERS.SLOW_START.stop();
            await starting;

            const promise = fetch(`${VALUES.SERVER_URLS.SLOW_START}/health/status`);

            expect(MEMORY_SERVERS.SLOW_START.started).toBe(false);
            await expect(promise).rejects.toThrow();
        });

        it('should leave the error to the start when stopped while a failing start is in progress', async () =>
        {
            const starting = HTTP_SERVERS.SLOW_FAILING_START.start();
            const stopping = HTTP_SERVERS.SLOW_FAILING_START.stop();

            await expect(starting).rejects.toEqual(new StartingHttpServerFailed(new Error(VALUES.MESSAGES.START_FAILED)));
            await expect(stopping).resolves.toBeUndefined();
        });
    });

    describe('GET /health', () =>
    {
        it('should respond with the health per health check', async () =>
        {
            const response = await fetch(`${defaultUrl}/health`);

            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ database: true, filestore: false });
        });
    });

    describe('GET /health/status', () =>
    {
        it('should respond with the health status', async () =>
        {
            const response = await fetch(`${defaultUrl}/health/status`);

            expect(response.status).toBe(200);
            expect(await response.text()).toBe('true');
        });
    });

    describe('GET /rpc/*procedure', () =>
    {
        it('should run the procedure with the query arguments', async () =>
        {
            const headers = { 'x-jitar-procedure-version': '1.2.3' };

            await fetch(`${defaultUrl}/rpc/domain/greet?name=John`, { headers });

            expect(defaultMemoryServer.lastRequest).toMatchObject({
                fqn: 'domain/greet',
                version: '1.2.3',
                args: { name: 'John' },
                mode: RunModes.NORMAL
            });
        });

        it('should decode the procedure name', async () =>
        {
            await fetch(`${defaultUrl}/rpc/domain%2Fgreet`);

            expect(defaultMemoryServer.lastRequest).toMatchObject({ fqn: 'domain/greet' });
        });

        it('should decode a procedure name with special characters', async () =>
        {
            await fetch(`${defaultUrl}/rpc/${VALUES.FQNS.SPECIAL_CHARACTERS_ENCODED}`);

            expect(defaultMemoryServer.lastRequest).toMatchObject({ fqn: VALUES.FQNS.SPECIAL_CHARACTERS });
        });
    });

    describe('HEAD /rpc/*procedure', () =>
    {
        it('should dry run the procedure with the query arguments', async () =>
        {
            await fetch(`${defaultUrl}/rpc/greet?name=John`, { method: 'HEAD' });

            expect(defaultMemoryServer.lastRequest).toMatchObject({
                fqn: 'greet',
                args: { name: 'John' },
                mode: RunModes.DRY
            });
        });

        it('should respond without a body', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/greet`, { method: 'HEAD' });

            expect(response.status).toBe(200);
            expect(await response.text()).toBe('');
        });
    });

    describe('POST /rpc/*procedure', () =>
    {
        it('should run the procedure with the body arguments', async () =>
        {
            await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ name: 'John' }) });

            expect(defaultMemoryServer.lastRequest).toMatchObject({
                fqn: 'greet',
                version: undefined,
                args: { name: 'John' },
                mode: RunModes.NORMAL
            });
        });

        it('should pass on the request headers without the connection specific ones', async () =>
        {
            const headers = { ...JSON_HEADERS, 'X-Custom': 'value' };

            await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers, body: '{}' });

            const { headers: passedHeaders } = defaultMemoryServer.lastRequest as { headers: Record<string, string> };

            expect(passedHeaders['x-custom']).toBe('value');
            expect(passedHeaders['content-type']).toBe('application/json');
            expect(Object.keys(passedHeaders)).not.toContain('connection');
            expect(Object.keys(passedHeaders)).not.toContain('content-length');
            expect(Object.keys(passedHeaders)).not.toContain('accept-encoding');
            expect(Object.keys(passedHeaders)).not.toContain('user-agent');
        });

        it('should not pass on the hop-by-hop headers', async () =>
        {
            const headers = { ...JSON_HEADERS, ...VALUES.HOP_BY_HOP_HEADERS };

            // A stream body is sent chunked, which adds the transfer-encoding header
            const body = ReadableStream.from([new TextEncoder().encode('{}')]);

            await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers, body, duplex: 'half' } as RequestInit);

            const { headers: passedHeaders } = defaultMemoryServer.lastRequest as { headers: Record<string, string> };

            expect(Object.keys(passedHeaders)).not.toContain('transfer-encoding');
            expect(Object.keys(passedHeaders)).not.toContain('te');
            expect(Object.keys(passedHeaders)).not.toContain('trailer');
            expect(Object.keys(passedHeaders)).not.toContain('proxy-connection');
        });

        it('should not pass on the content encoding of a decoded body', async () =>
        {
            const headers = { ...JSON_HEADERS, 'content-encoding': 'gzip' };
            const body = gzipSync(JSON.stringify({ name: 'John' }));

            await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers, body });

            const { args, headers: passedHeaders } = defaultMemoryServer.lastRequest as { args: Record<string, unknown>; headers: Record<string, string> };

            expect(args).toEqual({ name: 'John' });
            expect(Object.keys(passedHeaders)).not.toContain('content-encoding');
        });

        it('should pass on the forwarding headers when proxied', async () =>
        {
            const headers = { ...JSON_HEADERS, 'x-forwarded-host': 'proxy.host' };

            await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers, body: '{}' });

            const { headers: passedHeaders } = defaultMemoryServer.lastRequest as { headers: Record<string, string> };

            expect(passedHeaders['x-forwarded-host']).toBe('proxy.host');
            expect(passedHeaders['x-forwarded-proto']).toBeUndefined();
        });

        it('should set the forwarding headers when not proxied', async () =>
        {
            const headers = { ...JSON_HEADERS, 'x-forwarded-host': 'spoofed.host' };

            await fetch(`${unproxiedUrl}/rpc/greet`, { method: 'POST', headers, body: '{}' });

            const { headers: passedHeaders } = unproxiedMemoryServer.lastRequest as { headers: Record<string, string> };

            expect(passedHeaders['x-forwarded-proto']).toBe('http');
            expect(passedHeaders['x-forwarded-host']).toBe(`127.0.0.1:${VALUES.PORTS.UNPROXIED}`);
            expect(passedHeaders['x-forwarded-for']).toContain('127.0.0.1');
        });

        it('should reject a body that exceeds the body limit', async () =>
        {
            const body = JSON.stringify({ name: 'x'.repeat(VALUES.BODY_LIMIT) });

            const response = await fetch(`${unproxiedUrl}/rpc/tooLarge`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.status).toBe(413);
            expect(unproxiedMemoryServer.lastRequest).not.toMatchObject({ fqn: 'tooLarge' });
        });

        it('should reject a url-encoded body that exceeds the body limit', async () =>
        {
            const headers = { 'content-type': 'application/x-www-form-urlencoded' };
            const body = `name=${'x'.repeat(VALUES.BODY_LIMIT)}`;

            const response = await fetch(`${unproxiedUrl}/rpc/tooLargeEncoded`, { method: 'POST', headers, body });

            expect(response.status).toBe(413);
            expect(unproxiedMemoryServer.lastRequest).not.toMatchObject({ fqn: 'tooLargeEncoded' });
        });

        it('should run the procedure without arguments when there is no body', async () =>
        {
            await fetch(`${defaultUrl}/rpc/withoutBody`, { method: 'POST' });

            const { fqn, args } = defaultMemoryServer.lastRequest as { fqn: string; args: unknown };

            expect(fqn).toBe('withoutBody');
            expect(args).toStrictEqual({});
        });
    });

    describe('OPTIONS /rpc/*procedure', () =>
    {
        it('should dry run the procedure with the body arguments', async () =>
        {
            await fetch(`${defaultUrl}/rpc/greet`, { method: 'OPTIONS', headers: JSON_HEADERS, body: JSON.stringify({ name: 'John' }) });

            expect(defaultMemoryServer.lastRequest).toMatchObject({
                fqn: 'greet',
                args: { name: 'John' },
                mode: RunModes.DRY
            });
        });

        it('should dry run the procedure without arguments when there is no body', async () =>
        {
            await fetch(`${defaultUrl}/rpc/dryWithoutBody`, { method: 'OPTIONS' });

            const { fqn, args, mode } = defaultMemoryServer.lastRequest as { fqn: string; args: unknown; mode: string };

            expect(fqn).toBe('dryWithoutBody');
            expect(args).toStrictEqual({});
            expect(mode).toBe(RunModes.DRY);
        });
    });

    describe('POST /workers', () =>
    {
        it('should add the worker and respond with its id', async () =>
        {
            const { URL, PROCEDURE_NAMES, TRUST_KEY } = VALUES.WORKER;
            const headers = { ...JSON_HEADERS, 'x-jitar-trust-key': TRUST_KEY };
            const body = JSON.stringify({ url: URL, procedureNames: PROCEDURE_NAMES });

            const response = await fetch(`${defaultUrl}/workers`, { method: 'POST', headers, body });

            expect(defaultMemoryServer.lastRequest).toEqual({ url: URL, procedureNames: PROCEDURE_NAMES, trustKey: TRUST_KEY });
            expect(response.status).toBe(200);
            expect(await response.json()).toEqual({ id: VALUES.WORKER.ID });
        });

        it('should add the worker without a trust key when the header is missing', async () =>
        {
            const { URL, PROCEDURE_NAMES } = VALUES.WORKER;
            const body = JSON.stringify({ url: URL, procedureNames: PROCEDURE_NAMES });

            await fetch(`${defaultUrl}/workers`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(defaultMemoryServer.lastRequest).toEqual({ url: URL, procedureNames: PROCEDURE_NAMES, trustKey: undefined });
        });

        it('should respond with a bad request for an invalid worker', async () =>
        {
            const body = JSON.stringify({ url: 'invalid', procedureNames: VALUES.WORKER.PROCEDURE_NAMES });

            const response = await fetch(`${defaultUrl}/workers`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.status).toBe(400);
            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(await response.text()).toBe(VALUES.MESSAGES.INVALID_WORKER_URL);
        });

        it('should respond with a bad request without procedure names', async () =>
        {
            const body = JSON.stringify({ url: VALUES.WORKER.URL });

            const response = await fetch(`${defaultUrl}/workers`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.status).toBe(400);
            expect(await response.text()).toBe(VALUES.MESSAGES.MISSING_WORKER_PROCEDURE_NAMES);
        });

        it('should respond with a server error when adding the worker fails', async () =>
        {
            const body = JSON.stringify({ url: VALUES.FAILING_WORKER.URL, procedureNames: VALUES.WORKER.PROCEDURE_NAMES });

            const response = await fetch(`${defaultUrl}/workers`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.status).toBe(500);
            expect(await response.text()).toBe(VALUES.MESSAGES.INTERNAL_SERVER_ERROR);
        });
    });

    describe('POST /workers/:id/report', () =>
    {
        it('should report the worker state with the trust key from the header', async () =>
        {
            const headers = { ...JSON_HEADERS, 'x-jitar-trust-key': VALUES.WORKER.TRUST_KEY };
            const body = JSON.stringify({ state: VALUES.WORKER.STATE });

            const response = await fetch(`${defaultUrl}/workers/${VALUES.WORKER.ID}/report`, { method: 'POST', headers, body });

            expect(defaultMemoryServer.lastRequest).toEqual({ id: VALUES.WORKER.ID, state: VALUES.WORKER.STATE, trustKey: VALUES.WORKER.TRUST_KEY });
            expect(response.status).toBe(200);
        });

        it('should respond with a bad request without a state', async () =>
        {
            const response = await fetch(`${defaultUrl}/workers/${VALUES.WORKER.ID}/report`, { method: 'POST', headers: JSON_HEADERS, body: '{}' });

            expect(response.status).toBe(400);
            expect(await response.text()).toBe(VALUES.MESSAGES.MISSING_WORKER_STATE);
        });

        it('should respond with a bad request without a body', async () =>
        {
            const response = await fetch(`${defaultUrl}/workers/${VALUES.WORKER.ID}/report`, { method: 'POST' });

            expect(response.status).toBe(400);
            expect(await response.text()).toBe(VALUES.MESSAGES.MISSING_WORKER_STATE);
        });

        it('should respond with a server error when reporting the worker fails', async () =>
        {
            const body = JSON.stringify({ state: VALUES.WORKER.STATE });

            const response = await fetch(`${defaultUrl}/workers/${VALUES.FAILING_WORKER.ID}/report`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.status).toBe(500);
            expect(await response.text()).toBe(VALUES.MESSAGES.INTERNAL_SERVER_ERROR);
        });
    });

    describe('DELETE /workers/:id', () =>
    {
        it('should remove the worker with the trust key from the header', async () =>
        {
            const headers = { 'x-jitar-trust-key': VALUES.WORKER.TRUST_KEY };

            const response = await fetch(`${defaultUrl}/workers/${VALUES.WORKER.ID}`, { method: 'DELETE', headers });

            expect(defaultMemoryServer.lastRequest).toEqual({ id: VALUES.WORKER.ID, trustKey: VALUES.WORKER.TRUST_KEY });
            expect(response.status).toBe(200);
        });

        it('should remove the worker with the decoded id', async () =>
        {
            await fetch(`${defaultUrl}/workers/${VALUES.WORKER.SPECIAL_CHARACTERS_ID_ENCODED}`, { method: 'DELETE' });

            expect(defaultMemoryServer.lastRequest).toEqual({ id: VALUES.WORKER.SPECIAL_CHARACTERS_ID, trustKey: undefined });
        });

        it('should respond with a server error when removing the worker fails', async () =>
        {
            const response = await fetch(`${defaultUrl}/workers/${VALUES.FAILING_WORKER.ID}`, { method: 'DELETE' });

            expect(response.status).toBe(500);
            expect(await response.text()).toBe(VALUES.MESSAGES.INTERNAL_SERVER_ERROR);
        });
    });

    describe('Other requests', () =>
    {
        it('should provide the decoded file', async () =>
        {
            const response = await fetch(`${defaultUrl}/assets/my%20file.html`);

            expect(defaultMemoryServer.lastRequest).toEqual({ filename: 'assets/my file.html' });
            expect(response.headers.get('content-type')).toContain(VALUES.CONTENT_TYPES.HTML);
            expect(await response.text()).toBe('<html></html>');
        });

        it('should respond with a bad request for a malformed path', async () =>
        {
            const response = await fetch(`${defaultUrl}/%`);

            expect(response.status).toBe(400);
            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(await response.text()).toBe(VALUES.MESSAGES.INVALID_PATH);
        });
    });

    describe('Responses', () =>
    {
        it('should add the default headers', async () =>
        {
            const response = await fetch(`${defaultUrl}/health/status`);

            expect(response.headers.get('x-content-type-options')).toBe('nosniff');
            expect(response.headers.get('x-powered-by')).toBeNull();
        });

        it('should add the default and infra headers to an error response', async () =>
        {
            const response = await fetch(`${defaultUrl}/%`);

            expect(response.status).toBe(400);
            expect(response.headers.get('x-content-type-options')).toBe('nosniff');
            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
            expect(response.headers.get('cache-control')).toBe('no-store');
        });

        it('should add the default and infra headers to a body parser error', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers: JSON_HEADERS, body: '{ invalid' });

            expect(response.status).toBe(400);
            expect(response.headers.get('x-content-type-options')).toBe('nosniff');
            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
        });

        it('should add the infra headers to a health response', async () =>
        {
            const response = await fetch(`${defaultUrl}/health`);

            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
            expect(response.headers.get('cache-control')).toBe('no-cache');
        });

        it('should add the infra headers to a health status response', async () =>
        {
            const response = await fetch(`${defaultUrl}/health/status`);

            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
            expect(response.headers.get('cache-control')).toBe('no-cache');
        });

        it('should add the infra headers to an add worker response', async () =>
        {
            const body = JSON.stringify({ url: VALUES.WORKER.URL, procedureNames: VALUES.WORKER.PROCEDURE_NAMES });

            const response = await fetch(`${defaultUrl}/workers`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
            expect(response.headers.get('cache-control')).toBe('no-cache');
        });

        it('should add the infra headers to a report worker response', async () =>
        {
            const body = JSON.stringify({ state: VALUES.WORKER.STATE });

            const response = await fetch(`${defaultUrl}/workers/${VALUES.WORKER.ID}/report`, { method: 'POST', headers: JSON_HEADERS, body });

            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
            expect(response.headers.get('cache-control')).toBe('no-cache');
        });

        it('should add the infra security policy without cache control to a remove worker response', async () =>
        {
            const response = await fetch(`${defaultUrl}/workers/${VALUES.WORKER.ID}`, { method: 'DELETE' });

            expect(response.headers.get('content-security-policy')).toBe(VALUES.INFRA_SECURITY_POLICY);
            expect(response.headers.get('cache-control')).toBeNull();
        });

        it('should add the default cache control to an rpc result and leave its security policy to the application', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/text`);

            expect(response.headers.get('cache-control')).toBe('no-cache');
            expect(response.headers.get('content-security-policy')).toBeNull();
        });

        it('should add the default cache control to a file and leave its security policy to the application', async () =>
        {
            const response = await fetch(`${defaultUrl}/assets/my%20file.html`);

            expect(response.headers.get('cache-control')).toBe('public, max-age=86400');
            expect(response.headers.get('content-security-policy')).toBeNull();
        });

        it('should add the configured cache control to a file', async () =>
        {
            const response = await fetch(`${cacheControlledUrl}/assets/my%20file.html`);

            expect(response.headers.get('cache-control')).toBe(VALUES.FILE_CACHE_CONTROL);
        });

        it('should not store a file response that failed', async () =>
        {
            const response = await fetch(`${cacheControlledUrl}/${VALUES.FILENAMES.NON_EXISTING}`);

            expect(response.status).toBe(404);
            expect(response.headers.get('cache-control')).toBe('no-store');
        });

        it('should add the configured cache control to an rpc result', async () =>
        {
            const response = await fetch(`${cacheControlledUrl}/rpc/text`);

            expect(response.headers.get('cache-control')).toBe(VALUES.RPC_CACHE_CONTROL);
        });

        it('should not store an rpc result that failed', async () =>
        {
            const response = await fetch(`${cacheControlledUrl}/rpc/failed`);

            expect(response.status).toBe(500);
            expect(response.headers.get('cache-control')).toBe('no-store');
        });

        it('should replace the default cache control of a file with the one of the response', async () =>
        {
            const response = await fetch(`${defaultUrl}/${VALUES.FILENAMES.CACHED}`);

            expect(response.headers.get('cache-control')).toBe(VALUES.CACHE_CONTROL);
        });

        it('should replace the default cache control of an rpc result with the one of the response', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/cached`);

            expect(response.headers.get('cache-control')).toBe(VALUES.CACHE_CONTROL);
        });

        it('should send the security policy of an rpc result set by the application', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/secured`);

            expect(response.headers.get('content-security-policy')).toBe(VALUES.SECURITY_POLICY);
        });

        it('should keep the content type of the result over the one set by the application', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/retyped`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(response.headers.get('x-jitar-content-type')).toBe('text/plain');
        });

        it('should not add the jitar content type to a health response', async () =>
        {
            const response = await fetch(`${defaultUrl}/health/status`);

            expect(response.headers.get('x-jitar-content-type')).toBeNull();
        });

        it('should not add the jitar content type to a file', async () =>
        {
            const response = await fetch(`${defaultUrl}/assets/my%20file.html`);

            expect(response.headers.get('x-jitar-content-type')).toBeNull();
        });

        it('should send a text result as is', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/text`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(response.headers.get('x-jitar-content-type')).toBe('text/plain');
            expect(await response.text()).toBe('Hello, John!');
        });

        it('should send a json result as json', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/json`);

            expect(response.headers.get('content-type')).toContain('application/json');
            expect(response.headers.get('x-jitar-content-type')).toBe('application/json');
            expect(await response.json()).toEqual({ name: 'John' });
        });

        it('should send a boolean result as text with the original content type', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/boolean`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(response.headers.get('x-jitar-content-type')).toBe('application/boolean');
            expect(await response.text()).toBe('true');
        });

        it('should send a number result as text with the original content type', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/number`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(response.headers.get('x-jitar-content-type')).toBe('application/number');
            expect(await response.text()).toBe('42');
        });

        it('should send a null result as empty text with the original content type', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/null`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(response.headers.get('x-jitar-content-type')).toBe('application/null');
            expect(await response.text()).toBe('');
        });

        it('should send an undefined result as empty text with the original content type', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/undefined`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(response.headers.get('x-jitar-content-type')).toBe('application/undefined');
            expect(await response.text()).toBe('');
        });

        it('should send a result with an upper case content type as text', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/upperCased`);

            expect(response.headers.get('content-type')).toContain('text/plain');
            expect(await response.text()).toBe('true');
        });

        it('should not send the message headers of the response', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/messageHeaders`);

            expect(response.headers.get('content-encoding')).toBeNull();
            expect(response.headers.get('transfer-encoding')).toBeNull();
            expect(response.headers.get('keep-alive')).not.toBe('timeout=1');
            expect(response.headers.get('cache-control')).toBe('no-store');
            expect(await response.text()).toBe('Hello, John!');
        });

        it('should redirect when the response has a location header', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/redirect`, { redirect: 'manual' });

            expect(response.status).toBe(302);
            expect(response.headers.get('location')).toBe(VALUES.REDIRECT_LOCATION);
        });
    });

    describe('Errors', () =>
    {
        // An error after the response has started is not tested: the handlers only fail before
        // sending, so it cannot be triggered from a request

        it('should respond with the status of a body parser error', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/greet`, { method: 'POST', headers: JSON_HEADERS, body: '{ invalid' });

            expect(response.status).toBe(400);
            expect(await response.text()).toBe(VALUES.MESSAGES.BAD_REQUEST_STATUS);
        });

        it('should respond with a bad request for a malformed procedure name', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/%E0%A4%A`);

            expect(response.status).toBe(400);
            expect(await response.text()).toBe(VALUES.MESSAGES.BAD_REQUEST_STATUS);
        });

        it('should replace the jitar content type and cache control set before the error', async () =>
        {
            const response = await fetch(`${defaultUrl}/rpc/invalidHeaders`);

            expect(response.status).toBe(500);
            expect(response.headers.get('x-jitar-content-type')).toBeNull();
            expect(response.headers.get('cache-control')).toBe('no-store');
            expect(await response.text()).toBe(VALUES.MESSAGES.INTERNAL_SERVER_ERROR);
        });
    });
});
