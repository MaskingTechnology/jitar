
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { type Server as Http, STATUS_CODES } from 'node:http';

import { ErrorConverter, type RunMode, RunModes } from '@jitar/execution';
import { ContentTypes, type Server, type ServerResponse } from '@jitar/runtime';
import { type ValidationScheme, Validator } from '@jitar/validation';

import Defaults from './definitions/Defaults';
import HeaderKeys from './definitions/HeaderKeys';
import HeaderValues from './definitions/HeaderValues';
import IgnoredHeaderKeys from './definitions/IgnoredHeaderKeys';
import MessageHeaderKeys from './definitions/MessageHeaderKeys';
import StatusCodes from './definitions/StatusCodes';

import InvalidPath from './errors/InvalidPath';
import InvalidWorkerRequest from './errors/InvalidWorkerRequest';
import StartingHttpServerFailed from './errors/StartingHttpServerFailed';
import StoppingHttpServerFailed from './errors/StoppingHttpServerFailed';

import type HttpConfiguration from './types/HttpConfiguration';

// For a status that Node.js has no status text for
const FALLBACK_ERROR_MESSAGE = 'Server error';

export default class HttpServer
{
    readonly #server: Server;
    readonly #port: string;
    readonly #app: Express;
    readonly #proxied: boolean;
    #http?: Http;
    #pendingStart?: Promise<void>;

    readonly #validator = new Validator();
    readonly #errorConverter = new ErrorConverter();

    constructor(server: Server, configuration: HttpConfiguration)
    {
        this.#port = configuration.port ?? Defaults.PORT_NUMBER;
        this.#proxied = configuration.proxied ?? Defaults.PROXIED;

        const bodyLimit = configuration.bodyLimit ?? Defaults.BODY_LIMIT;

        this.#server = server;
        this.#app = express();

        this.#setupExpress(bodyLimit);
        this.#setupRoutes();
    }

    start(): Promise<void>
    {
        // Kept while starting, so a stop can wait for it instead of the listener starting after the stop
        this.#pendingStart ??= this.#start().finally(() => { this.#pendingStart = undefined; });

        return this.#pendingStart;
    }

    async stop(): Promise<void>
    {
        // A failed start is reported by start itself; the stop only waits for it to end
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

    #setupExpress(bodyLimit: number): void
    {
        this.#app.use(express.json({ limit: bodyLimit }));
        this.#app.use(express.urlencoded({ extended: false, limit: bodyLimit }));
        this.#app.use((request, response, next) => this.#addDefaultHeaders(response, next));

        this.#app.disable(HeaderKeys.POWERED_BY);
    }

    #setupRoutes(): void
    {
        // The handlers return their promise, so Express passes a rejection on to the error handler
        this.#app.get('/health', (_$1, response) => this.#getHealth(response));
        this.#app.get('/health/status', (_$2, response) => this.#isHealthy(response));

        // Registered before GET, because Express routes a HEAD request to the GET handler, which would run the procedure
        this.#app.head('/rpc/*procedure', (_$3, response) => this.#rejectMethod(response));
        this.#app.get('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractQueryArguments(request), RunModes.NORMAL));
        this.#app.post('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractBodyArguments(request), RunModes.NORMAL));
        this.#app.options('/rpc/*procedure', (request, response) => this.#run(request, response, this.#extractBodyArguments(request), RunModes.DRY));

        this.#app.post('/workers', (request, response) => this.#addWorker(request, response));
        this.#app.post('/workers/:id/report', (request, response) => this.#reportWorker(request, response));
        this.#app.delete('/workers/:id', (request, response) => this.#removeWorker(request, response));

        this.#app.use((request, response) => this.#provide(request, response));

        // Registered last, so it handles the errors of all routes and of the body parsers
        this.#app.use((error: unknown, request: Request, response: Response, next: NextFunction) => this.#handleError(error, response, next));
    }

    async #start(): Promise<void>
    {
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

        return new Promise((resolve, reject) =>
        {
            // Express calls back without an error once listening, and with the error when listening fails
            this.#http = this.#app.listen(this.#port, (error?: Error) =>
            {
                if (error === undefined)
                {
                    return resolve();
                }

                this.#http = undefined;

                reject(error);
            });
        });
    }

    async #rollBackStart(): Promise<void>
    {
        // Best effort: the error that made the start fail is the one that gets reported.
        // The Jitar server ignores the stop when it did not start.
        await this.#server.stop().catch(() => undefined);
    }

    async #stopHttp(): Promise<void>
    {
        const http = this.#http;

        if (http === undefined)
        {
            return;
        }

        // Cleared before closing, so a second stop does not close the listener again
        this.#http = undefined;

        return new Promise((resolve, reject) =>
        {
            http.close(error => error === undefined ? resolve() : reject(error));
        });
    }

    #addDefaultHeaders(response: Response, next: NextFunction): void
    {
        response.setHeader(HeaderKeys.CONTENT_TYPE_OPTIONS, HeaderValues.NO_SNIFF);

        next();
    }

    async #getHealth(response: Response): Promise<Response>
    {
        const serverResponse = await this.#server.getHealth();

        return this.#transformResponse(response, serverResponse);
    }

    async #isHealthy(response: Response): Promise<Response>
    {
        const serverResponse = await this.#server.isHealthy();

        return this.#transformResponse(response, serverResponse);
    }

    #rejectMethod(response: Response): Response
    {
        response.setHeader(HeaderKeys.ALLOW, HeaderValues.RPC_METHODS);

        return response.status(StatusCodes.METHOD_NOT_ALLOWED).end();
    }

    // The route decides where the arguments come from (query or body) and how to run (normal or dry)
    async #run(request: Request, response: Response, args: Record<string, unknown>, mode: RunMode): Promise<Response>
    {
        const fqn = this.#extractFqn(request);
        const version = this.#extractVersion(request);
        const headers = this.#extractHeaders(request);

        const serverResponse = await this.#server.run({ fqn, version, args, headers, mode });

        return this.#transformResponse(response, serverResponse);
    }

    async #addWorker(request: Request, response: Response): Promise<Response>
    {
        const args = this.#extractBodyArguments(request);

        this.#validateWorkerRequest(args,
        {
            url: { type: 'url', required: true },
            procedureNames: { type: 'list', required: true, items: { type: 'string' } },
            trustKey: { type: 'string', required: false }
        });

        // Picked one by one, so no other field of the body reaches the server
        const url = args.url as string;
        const procedureNames = args.procedureNames as string[];
        const trustKey = args.trustKey as string | undefined;

        const serverResponse = await this.#server.addWorker({ url, procedureNames, trustKey });

        return this.#transformResponse(response, serverResponse);
    }

    async #reportWorker(request: Request, response: Response): Promise<Response>
    {
        // The route only matches a non-empty id, and the trust key is a single string header
        const id = request.params.id as string;
        const state = request.body?.state;
        const trustKey = request.get(HeaderKeys.JITAR_TRUST_KEY);

        this.#validateWorkerRequest({ state }, { state: { type: 'string', required: true } });

        const serverResponse = await this.#server.reportWorker({ id, state, trustKey });

        return this.#transformResponse(response, serverResponse);
    }

    async #removeWorker(request: Request, response: Response): Promise<Response>
    {
        // Nothing to validate: the route only matches a non-empty id, and the trust key is a single string header
        const id = request.params.id as string;
        const trustKey = request.get(HeaderKeys.JITAR_TRUST_KEY);

        const serverResponse = await this.#server.removeWorker({ id, trustKey });

        return this.#transformResponse(response, serverResponse);
    }

    #validateWorkerRequest(args: Record<string, unknown>, scheme: ValidationScheme): void
    {
        const validation = this.#validator.validate(args, scheme);

        if (validation.valid === false)
        {
            throw new InvalidWorkerRequest(validation);
        }
    }

    async #provide(request: Request, response: Response): Promise<Response>
    {
        const path = request.path.substring(1).trim();
        const filename = this.#decodePath(path);

        const serverResponse = await this.#server.provide({ filename });

        return this.#transformResponse(response, serverResponse);
    }

    #decodePath(path: string): string
    {
        try
        {
            return decodeURIComponent(path);
        }
        catch
        {
            // A malformed percent-encoding is a client error, not a server error
            throw new InvalidPath(path);
        }
    }

    #handleError(error: unknown, response: Response, next: NextFunction): void
    {
        // Express can only end the connection when the response has already started
        if (response.headersSent)
        {
            return next(error);
        }

        const status = this.#getErrorStatus(error);
        const message = this.#getErrorMessage(error, status);

        // Sent as plain text, because send() serves a string as HTML and a message can contain request input
        response.status(status).type(ContentTypes.TEXT).send(message);
    }

    #getErrorStatus(error: unknown): number
    {
        // Errors of Express and its body parsers carry the status to respond with (for example 400 or 413)
        if (this.#hasStatus(error))
        {
            return error.status;
        }

        // Jitar errors get the status of their class (for example BadRequest: 400), any other error 500
        return this.#errorConverter.toStatus(error);
    }

    #getErrorMessage(error: unknown, status: number): string
    {
        // Only the messages of our own client errors are sent; the others can expose internal details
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

    #extractFqn(request: Request): string
    {
        // The router splits the procedure parameter on slashes and decodes each segment (a malformed encoding is a 400)
        const segments = request.params.procedure as string[];

        return segments.join('/').trim();
    }

    #extractVersion(request: Request): string | undefined
    {
        return request.get(HeaderKeys.JITAR_PROCEDURE_VERSION);
    }

    #extractQueryArguments(request: Request): Record<string, unknown>
    {
        return { ...request.query };
    }

    #extractBodyArguments(request: Request): Record<string, unknown>
    {
        // Express leaves the body undefined when there is none, or when no parser supports its content type
        return request.body ?? {};
    }

    #extractHeaders(request: Request): Record<string, string>
    {
        const headers: Record<string, string> = {};

        // The names are lower-cased by Node.js
        for (const [key, value] of Object.entries(request.headers))
        {
            if (value === undefined || IgnoredHeaderKeys.includes(key))
            {
                continue;
            }

            headers[key] = value.toString();
        }

        if (this.#proxied === false)
        {
            headers[HeaderKeys.X_FORWARDED_PROTO] = request.protocol;
            headers[HeaderKeys.X_FORWARDED_HOST] = request.host;
            headers[HeaderKeys.X_FORWARDED_FOR] = request.ip ?? '';
        }

        return headers;
    }

    #transformResponse(response: Response, serverResponse: ServerResponse): Response
    {
        const status = this.#transformStatus(serverResponse);
        const contentType = this.#transformContentType(serverResponse);

        response.status(status);
        response.setHeader(HeaderKeys.CONTENT_TYPE, contentType);
        response.setHeader(HeaderKeys.JITAR_CONTENT_TYPE, serverResponse.contentType);

        for (const [name, value] of Object.entries(serverResponse.headers))
        {
            // Set by Express for this response; another value breaks its framing
            if (MessageHeaderKeys.includes(name.toLowerCase()))
            {
                continue;
            }

            response.setHeader(name, value);
        }

        const result = this.#transformResult(serverResponse);

        return response.send(result);
    }

    #transformStatus(serverResponse: ServerResponse): number
    {
        return serverResponse.headers.location !== undefined
            ? StatusCodes.FOUND
            : serverResponse.status;
    }

    #transformContentType(serverResponse: ServerResponse): string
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

    #transformResult(serverResponse: ServerResponse): unknown
    {
        const result = serverResponse.result;

        if (typeof result === 'number' || typeof result === 'boolean')
        {
            return String(result);
        }

        return result;
    }
}
