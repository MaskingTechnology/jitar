
import { once } from 'node:events';
import { type Server as Http, STATUS_CODES, validateHeaderValue } from 'node:http';

import express, { type Express, type NextFunction, type Request as ExpressRequest, type Response as ExpressResponse } from 'express';

import { ErrorConverter, type RunMode, RunModes } from '@jitar/execution';
import { ContentTypes, type Server as JitarServer, type ServerResponse as JitarServerResponse } from '@jitar/runtime';
import { type ValidationScheme, Validator } from '@jitar/validation';

import Defaults from './definitions/Defaults';
import HeaderKeys from './definitions/HeaderKeys';
import HeaderValues from './definitions/HeaderValues';
import IgnoredHeaderKeys from './definitions/IgnoredHeaderKeys';
import MessageHeaderKeys from './definitions/MessageHeaderKeys';
import StatusCodes from './definitions/StatusCodes';

import InvalidPath from './errors/InvalidPath';
import InvalidWorkerRequest from './errors/InvalidWorkerRequest';
import RestartingHttpServerNotSupported from './errors/RestartingHttpServerNotSupported';
import StartingHttpServerFailed from './errors/StartingHttpServerFailed';
import StoppingHttpServerFailed from './errors/StoppingHttpServerFailed';

import type HttpConfiguration from './types/HttpConfiguration';

const FALLBACK_ERROR_MESSAGE = 'Server error';

export default class HttpServer
{
    readonly #server: JitarServer;
    readonly #port: string;
    readonly #app: Express;
    readonly #proxied: boolean;
    readonly #fileCacheControl: string;
    readonly #rpcCacheControl: string;

    #http?: Http;
    #pendingStart?: Promise<void>;
    #stopping?: Promise<void>;

    readonly #validator = new Validator();
    readonly #errorConverter = new ErrorConverter();

    constructor(server: JitarServer, configuration: HttpConfiguration)
    {
        this.#port = configuration.port ?? Defaults.PORT_NUMBER;
        this.#proxied = configuration.proxied ?? Defaults.PROXIED;
        this.#fileCacheControl = configuration.fileCacheControl ?? Defaults.FILE_CACHE_CONTROL;
        this.#rpcCacheControl = configuration.rpcCacheControl ?? Defaults.RPC_CACHE_CONTROL;

        const bodyLimit = configuration.bodyLimit ?? Defaults.BODY_LIMIT;

        validateHeaderValue(HeaderKeys.CACHE_CONTROL, this.#fileCacheControl);
        validateHeaderValue(HeaderKeys.CACHE_CONTROL, this.#rpcCacheControl);

        this.#server = server;
        this.#app = express();

        this.#setupExpress(bodyLimit);
        this.#setupRoutes();
    }

    start(): Promise<void>
    {
        this.#pendingStart ??= this.#start().finally(() => { this.#pendingStart = undefined; });

        return this.#pendingStart;
    }

    stop(): Promise<void>
    {
        // The lifecycle is one-shot, like the one of the server: the first stop is final
        this.#stopping ??= this.#stop();

        return this.#stopping;
    }

    #setupExpress(bodyLimit: number): void
    {
        this.#app.disable(HeaderKeys.POWERED_BY);

        this.#app.use((_$0, response, next) => this.#addDefaultHeaders(response, next));

        this.#app.use(express.json({ limit: bodyLimit }));
        this.#app.use(express.urlencoded({ extended: false, limit: bodyLimit }));
    }

    #setupRoutes(): void
    {
        this.#app.get('/health', (_$1, response) => this.#getHealth(response));
        this.#app.get('/health/status', (_$2, response) => this.#isHealthy(response));

        this.#app.head('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractQueryArguments(request), RunModes.DRY));
        this.#app.get('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractQueryArguments(request), RunModes.NORMAL));
        this.#app.post('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractBodyArguments(request), RunModes.NORMAL));
        this.#app.options('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractBodyArguments(request), RunModes.DRY));

        this.#app.post('/workers', (request, response) => this.#addWorker(request, response));
        this.#app.post('/workers/:id/report', (request, response) => this.#reportWorker(request, response));
        this.#app.delete('/workers/:id', (request, response) => this.#removeWorker(request, response));

        this.#app.use((request, response) => this.#provide(request, response));

        this.#app.use((error: unknown, _$4: ExpressRequest, response: ExpressResponse, next: NextFunction) => this.#handleError(error, response, next));
    }

    async #start(): Promise<void>
    {
        if (this.#stopping !== undefined)
        {
            throw new RestartingHttpServerNotSupported();
        }

        try
        {
            await this.#server.start();

            await this.#startHttp();
        }
        catch (error: unknown)
        {
            await this.#rollBackStart();

            throw new StartingHttpServerFailed(error);
        }
    }

    async #startHttp(): Promise<void>
    {
        if (this.#http !== undefined)
        {
            return;
        }

        const http = this.#app.listen(this.#port);

        await once(http, 'listening');

        this.#http = http;
    }

    async #rollBackStart(): Promise<void>
    {
        // Best effort: the error that made the start fail is the one that gets reported.
        return await this.#server.stop().catch(() => undefined);
    }

    async #stop(): Promise<void>
    {
        await this.#pendingStart?.catch(() => undefined);

        try
        {
            await this.#stopHttp();
            await this.#server.stop();
        }
        catch (error: unknown)
        {
            throw new StoppingHttpServerFailed(error);
        }
    }

    async #stopHttp(): Promise<void>
    {
        if (this.#http === undefined)
        {
            return;
        }

        const http = this.#http;

        this.#http = undefined;

        await once(http.close(), 'close');
    }

    #addDefaultHeaders(expressResponse: ExpressResponse, next: NextFunction): void
    {
        expressResponse.setHeader(HeaderKeys.CONTENT_TYPE_OPTIONS, HeaderValues.NO_SNIFF);

        next();
    }

    async #getHealth(expressResponse: ExpressResponse): Promise<ExpressResponse>
    {
        const serverResponse = await this.#server.getHealth();

        expressResponse.setHeader(HeaderKeys.CONTENT_SECURITY_POLICY, HeaderValues.INFRA_SECURITY_POLICY);
        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, HeaderValues.NO_CACHE);

        return this.#transformResponse(expressResponse, serverResponse);
    }

    async #isHealthy(expressResponse: ExpressResponse): Promise<ExpressResponse>
    {
        const serverResponse = await this.#server.isHealthy();

        expressResponse.setHeader(HeaderKeys.CONTENT_SECURITY_POLICY, HeaderValues.INFRA_SECURITY_POLICY);
        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, HeaderValues.NO_CACHE);

        return this.#transformResponse(expressResponse, serverResponse);
    }

    async #run(expressRequest: ExpressRequest, expressResponse: ExpressResponse, args: Record<string, unknown>, mode: RunMode): Promise<ExpressResponse>
    {
        const fqn = this.#extractFqn(expressRequest);
        const version = this.#extractVersion(expressRequest);
        const headers = this.#extractHeaders(expressRequest);

        const serverResponse = await this.#server.run({ fqn, version, args, headers, mode });
        const cacheControl = this.#getRpcCacheControl(serverResponse);

        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, cacheControl);

        return this.#transformResponse(expressResponse, serverResponse, true);
    }

    async #addWorker(expressRequest: ExpressRequest, expressResponse: ExpressResponse): Promise<ExpressResponse>
    {
        const args = this.#extractBodyArguments(expressRequest);

        this.#validateWorkerRequest(args,
        {
            url: { type: 'url', required: true },
            procedureNames: { type: 'list', required: true, items: { type: 'string' } }
        });

        const url = args.url as string;
        const procedureNames = args.procedureNames as string[];
        const trustKey = expressRequest.get(HeaderKeys.JITAR_TRUST_KEY);

        const serverResponse = await this.#server.addWorker({ url, procedureNames, trustKey });

        expressResponse.setHeader(HeaderKeys.CONTENT_SECURITY_POLICY, HeaderValues.INFRA_SECURITY_POLICY);
        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, HeaderValues.NO_CACHE);

        return this.#transformResponse(expressResponse, serverResponse);
    }

    async #reportWorker(expressRequest: ExpressRequest, expressResponse: ExpressResponse): Promise<ExpressResponse>
    {
        const id = expressRequest.params.id as string;
        const state = expressRequest.body?.state;
        const trustKey = expressRequest.get(HeaderKeys.JITAR_TRUST_KEY);

        this.#validateWorkerRequest({ state }, { state: { type: 'string', required: true } });

        const serverResponse = await this.#server.reportWorker({ id, state, trustKey });

        expressResponse.setHeader(HeaderKeys.CONTENT_SECURITY_POLICY, HeaderValues.INFRA_SECURITY_POLICY);
        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, HeaderValues.NO_CACHE);

        return this.#transformResponse(expressResponse, serverResponse);
    }

    async #removeWorker(expressRequest: ExpressRequest, expressResponse: ExpressResponse): Promise<ExpressResponse>
    {
        const id = expressRequest.params.id as string;
        const trustKey = expressRequest.get(HeaderKeys.JITAR_TRUST_KEY);

        const serverResponse = await this.#server.removeWorker({ id, trustKey });

        expressResponse.setHeader(HeaderKeys.CONTENT_SECURITY_POLICY, HeaderValues.INFRA_SECURITY_POLICY);

        return this.#transformResponse(expressResponse, serverResponse);
    }

    #validateWorkerRequest(args: Record<string, unknown>, scheme: ValidationScheme): void
    {
        const validation = this.#validator.validate(args, scheme);

        if (validation.valid === false)
        {
            throw new InvalidWorkerRequest(validation);
        }
    }

    async #provide(expressRequest: ExpressRequest, expressResponse: ExpressResponse): Promise<ExpressResponse>
    {
        const path = expressRequest.path.substring(1).trim();
        const filename = this.#decodePath(path);

        const serverResponse = await this.#server.provide({ filename });
        const cacheControl = this.#getFileCacheControl(serverResponse);

        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, cacheControl);

        return this.#transformResponse(expressResponse, serverResponse);
    }

    #extractFqn(expressRequest: ExpressRequest): string
    {
        const segments = expressRequest.params.procedure as string[];

        return segments.join('/').trim();
    }

    #extractVersion(expressRequest: ExpressRequest): string | undefined
    {
        return expressRequest.get(HeaderKeys.JITAR_PROCEDURE_VERSION);
    }

    #extractQueryArguments(expressRequest: ExpressRequest): Record<string, unknown>
    {
        return { ...expressRequest.query };
    }

    #extractBodyArguments(expressRequest: ExpressRequest): Record<string, unknown>
    {
        return expressRequest.body ?? {};
    }

    #decodePath(path: string): string
    {
        try
        {
            return decodeURIComponent(path);
        }
        catch
        {
            throw new InvalidPath(path);
        }
    }

    #getRpcCacheControl(serverResponse: JitarServerResponse): string
    {
        return this.#isErrorStatus(serverResponse.status)
            ? HeaderValues.NO_STORE
            : this.#rpcCacheControl;
    }

    #getFileCacheControl(serverResponse: JitarServerResponse): string
    {
        return this.#isErrorStatus(serverResponse.status)
            ? HeaderValues.NO_STORE
            : this.#fileCacheControl;
    }

    #handleError(error: unknown, expressResponse: ExpressResponse, next: NextFunction): void
    {
        if (expressResponse.headersSent)
        {
            return next(error);
        }

        const status = this.#getErrorStatus(error);
        const message = this.#getErrorMessage(error, status);

        expressResponse.removeHeader(HeaderKeys.JITAR_CONTENT_TYPE);
        expressResponse.setHeader(HeaderKeys.CACHE_CONTROL, HeaderValues.NO_STORE);
        expressResponse.setHeader(HeaderKeys.CONTENT_SECURITY_POLICY, HeaderValues.INFRA_SECURITY_POLICY);
        expressResponse.status(status).type(ContentTypes.TEXT).send(message);
    }

    #getErrorStatus(error: unknown): number
    {
        if (this.#hasStatus(error))
        {
            return error.status;
        }

        return this.#errorConverter.toStatus(error);
    }

    #getErrorMessage(error: unknown, status: number): string
    {
        if (error instanceof Error && this.#hasStatus(error) === false && status < 500)
        {
            return error.message;
        }

        return STATUS_CODES[status] ?? FALLBACK_ERROR_MESSAGE;
    }

    #hasStatus(error: unknown): error is Error & { status: number }
    {
        return error instanceof Error && 'status' in error && typeof error.status === 'number';
    }

    #isErrorStatus(status: number): boolean
    {
        return status > 399;
    }

    #extractHeaders(expressRequest: ExpressRequest): Record<string, string>
    {
        const headers: Record<string, string> = {};

        for (const [key, value] of Object.entries(expressRequest.headers))
        {
            if (value === undefined || IgnoredHeaderKeys.includes(key))
            {
                continue;
            }

            headers[key] = value.toString();
        }

        if (this.#proxied === false)
        {
            headers[HeaderKeys.X_FORWARDED_PROTO] = expressRequest.protocol;
            headers[HeaderKeys.X_FORWARDED_HOST] = expressRequest.host;
            headers[HeaderKeys.X_FORWARDED_FOR] = expressRequest.ip ?? '';
        }

        return headers;
    }

    #transformResponse(expressResponse: ExpressResponse, serverResponse: JitarServerResponse, serialized = false): ExpressResponse
    {
        const status = this.#transformStatus(serverResponse);
        const contentType = this.#transformContentType(serverResponse);

        for (const [key, value] of Object.entries(serverResponse.headers))
        {
            if (MessageHeaderKeys.includes(key.toLowerCase()))
            {
                continue;
            }

            // Application specific headers are added to the response, and allow overwriting defaults
            expressResponse.setHeader(key, value);
        }

        expressResponse.status(status);
        expressResponse.setHeader(HeaderKeys.CONTENT_TYPE, contentType);

        if (serialized) expressResponse.setHeader(HeaderKeys.JITAR_CONTENT_TYPE, serverResponse.contentType);

        const result = this.#transformResult(serverResponse.result);

        return expressResponse.send(result);
    }

    #transformStatus(serverResponse: JitarServerResponse): number
    {
        return serverResponse.headers.location !== undefined
            ? StatusCodes.FOUND
            : serverResponse.status;
    }

    #transformContentType(serverResponse: JitarServerResponse): string
    {
        const contentType = serverResponse.contentType.toLowerCase();

        switch (contentType)
        {
            case ContentTypes.BOOLEAN:
            case ContentTypes.NUMBER:
            case ContentTypes.UNDEFINED:
            case ContentTypes.NULL:
                return ContentTypes.TEXT;
        }

        return contentType;
    }

    #transformResult(result: unknown): unknown
    {
        if (typeof result === 'number' || typeof result === 'boolean')
        {
            return String(result);
        }

        return result;
    }
}
