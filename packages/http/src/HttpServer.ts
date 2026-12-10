
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { type Server as Http, STATUS_CODES } from 'node:http';

import { ErrorConverter, type RunMode, RunModes } from '@jitar/execution';
import { ContentTypes, type Server, type ServerResponse } from '@jitar/runtime';
import { Validator } from '@jitar/validation';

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

const RPC_PATH = '/rpc/';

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
        if (this.#pendingStart === undefined)
        {
            this.#pendingStart = this.#start().finally(() => { this.#pendingStart = undefined; });
        }

        return this.#pendingStart;
    }

    async stop(): Promise<void>
    {
        await this.#awaitPendingStart();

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
        this.#app.use(this.#addDefaultHeaders.bind(this));

        this.#app.disable(HeaderKeys.POWERED_BY);
    }

    #setupRoutes(): void
    {
        // The handlers return their promise, so Express passes a rejection on to the error handler
        this.#app.get('/health', (request, response) => this.#getHealth(request, response));
        this.#app.get('/health/status', (request, response) => this.#isHealthy(request, response));

        // Registered before GET, because Express routes a HEAD request to the GET handler, which would run the procedure
        this.#app.head('/rpc/*procedure', (request, response) => this.#rejectMethod(response));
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

    #startHttp(): Promise<void>
    {
        if (this.#http !== undefined)
        {
            return Promise.resolve();
        }

        return new Promise((resolve, reject) =>
        {
            // Express calls back without an error once listening, and with the error when listening fails
            this.#http = this.#app.listen(this.#port, (error?: Error) =>
            {
                if (error !== undefined)
                {
                    this.#http = undefined;

                    reject(error);

                    return;
                }

                resolve();
            });
        });
    }

    async #rollBackStart(): Promise<void>
    {
        // Best effort: the error that made the start fail is the one that gets reported.
        // The Jitar server ignores the stop when it did not start.
        await this.#server.stop().catch(() => undefined);
    }

    async #awaitPendingStart(): Promise<void>
    {
        if (this.#pendingStart === undefined)
        {
            return;
        }

        // A failed start is reported by start itself; the stop only waits for it to end
        await this.#pendingStart.catch(() => undefined);
    }

    #stopHttp(): Promise<void>
    {
        const http = this.#http;

        if (http === undefined)
        {
            return Promise.resolve();
        }

        // Cleared before closing, so a second stop does not close the listener again
        this.#http = undefined;

        return new Promise((resolve, reject) =>
        {
            http.close(error =>
            {
                if (error !== undefined)
                {
                    reject(error);

                    return;
                }

                resolve();
            });
        });
    }

    #addDefaultHeaders(request: Request, response: Response, next: NextFunction): void
    {
        response.setHeader(HeaderKeys.CONTENT_TYPE_OPTIONS, HeaderValues.NO_SNIFF);

        return next();
    }

    async #getHealth(request: Request, response: Response): Promise<Response>
    {
        const serverResponse = await this.#server.getHealth();

        return this.#transformResponse(response, serverResponse);
    }

    async #isHealthy(request: Request, response: Response): Promise<Response>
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

        const validation = this.#validator.validate(args,
        {
            url: { type: 'url', required: true },
            procedureNames: { type: 'list', required: true, items: { type: 'string' } },
            trustKey: { type: 'string', required: false }
        });

        if (validation.valid === false)
        {
            throw new InvalidWorkerRequest(validation);
        }

        const url = args.url as string;
        const procedureNames = args.procedureNames as string[];
        const trustKey = args.trustKey as string | undefined;

        const serverResponse = await this.#server.addWorker({ url, procedureNames, trustKey });

        return this.#transformResponse(response, serverResponse);
    }

    async #reportWorker(request: Request, response: Response): Promise<Response>
    {
        const args =
        {
            id: request.params.id,
            state: request.body?.state,
            trustKey: request.headers[HeaderKeys.JITAR_TRUST_KEY]
        };

        const validation = this.#validator.validate(args,
        {
            id: { type: 'string', required: true },
            state: { type: 'string', required: true },
            trustKey: { type: 'string', required: false }
        });

        if (validation.valid === false)
        {
            throw new InvalidWorkerRequest(validation);
        }

        const id = args.id as string;
        const state = args.state as string;
        const trustKey = args.trustKey as string | undefined;

        const serverResponse = await this.#server.reportWorker({ id, state, trustKey });

        return this.#transformResponse(response, serverResponse);
    }

    async #removeWorker(request: Request, response: Response): Promise<Response>
    {
        const args = { id: request.params.id, trustKey: request.headers[HeaderKeys.JITAR_TRUST_KEY] };

        const validation = this.#validator.validate(args,
        {
            id: { type: 'string', required: true },
            trustKey: { type: 'string', required: false }
        });

        if (validation.valid === false)
        {
            throw new InvalidWorkerRequest(validation);
        }

        const id = args.id as string;
        const trustKey = args.trustKey as string | undefined;

        const serverResponse = await this.#server.removeWorker({ id, trustKey });

        return this.#transformResponse(response, serverResponse);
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
        // Cannot fail: the router already rejects a malformed encoding with a 400 when it decodes the procedure parameter
        const decodedFqn = decodeURIComponent(request.path.trim());

        return decodedFqn.substring(RPC_PATH.length).trim();
    }

    #extractVersion(request: Request): string | undefined
    {
        const versionString = request.headers[HeaderKeys.JITAR_PROCEDURE_VERSION];

        return Array.isArray(versionString) ? versionString[0] : versionString;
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

        for (const [key, value] of Object.entries(request.headers))
        {
            if (value === undefined)
            {
                continue;
            }

            const lowerKey = key.toLowerCase();
            const stringValue = value.toString();

            if (IgnoredHeaderKeys.includes(lowerKey))
            {
                continue;
            }

            headers[lowerKey] = stringValue;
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
        if (serverResponse.headers.location !== undefined)
        {
            return StatusCodes.FOUND;
        }

        return serverResponse.status;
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
