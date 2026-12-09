
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { type Server as Http, STATUS_CODES } from 'node:http';

import { RunModes } from '@jitar/execution';
import { ContentTypes, type Server, type ServerResponse } from '@jitar/runtime';
import { Validator } from '@jitar/validation';

import Defaults from './definitions/Defaults';
import HeaderKeys from './definitions/HeaderKeys';
import HeaderValues from './definitions/HeaderValues';
import { type HttpConfiguration } from './definitions/HttpConfiguration';
import IgnoredHeaderKeys from './definitions/IgnoredHeaderKeys';

import StartingHttpServerFailed from './errors/StartingHttpServerFailed';
import StoppingHttpServerFailed from './errors/StoppingHttpServerFailed';

export default class HttpServer
{
    readonly #server: Server;
    readonly #port: string;
    readonly #app: Express;
    readonly #proxied: boolean;
    #http?: Http;

    readonly #validator = new Validator();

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

    async start(): Promise<void>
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

    async stop(): Promise<void>
    {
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

        this.#app.get('/rpc/*procedure', (request, response) => this.#runGet(request, response));
        this.#app.post('/rpc/*procedure', (request, response) => this.#runPost(request, response));
        this.#app.options('/rpc/*procedure', (request, response) => this.#runOptions(request, response));

        this.#app.post('/workers', (request, response) => this.#addWorker(request, response));
        this.#app.post('/workers/:id/report', (request, response) => this.#reportWorker(request, response));
        this.#app.delete('/workers/:id', (request, response) => this.#removeWorker(request, response));

        this.#app.use((request, response) => this.#provide(request, response));

        // custom error handler for translating our own responses.
        this.#app.use((error: unknown, request: Request, response: Response, next: NextFunction) => this.#handleError(error, response, next));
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

    async #runGet(request: Request, response: Response): Promise<Response>
    {
        const fqn = this.#extractFqn(request);
        const version = this.#extractVersion(request);
        const args = this.#extractQueryArguments(request);
        const headers = this.#extractHeaders(request);
        const mode = RunModes.NORMAL;

        const serverResponse = await this.#server.run({ fqn, version, args, headers, mode });

        return this.#transformResponse(response, serverResponse);
    }

    async #runPost(request: Request, response: Response): Promise<Response>
    {
        const fqn = this.#extractFqn(request);
        const version = this.#extractVersion(request);
        const args = this.#extractBodyArguments(request);
        const headers = this.#extractHeaders(request);
        const mode = RunModes.NORMAL;

        const serverResponse = await this.#server.run({ fqn, version, args, headers, mode });

        return this.#transformResponse(response, serverResponse);
    }

    async #runOptions(request: Request, response: Response): Promise<Response>
    {
        const fqn = this.#extractFqn(request);
        const version = this.#extractVersion(request);
        const args = this.#extractBodyArguments(request);
        const headers = this.#extractHeaders(request);
        const mode = RunModes.DRY;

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
            return response.status(400).send(validation.errors.join('\n'));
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
            return response.status(400).send(validation.errors.join('\n'));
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
            return response.status(400).send(validation.errors.join('\n'));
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

        if (filename === undefined)
        {
            return response.status(400).send('Invalid path');
        }

        const serverResponse = await this.#server.provide({ filename });

        return this.#transformResponse(response, serverResponse);
    }

    #decodePath(path: string): string | undefined
    {
        try
        {
            return decodeURIComponent(path);
        }
        catch
        {
            // A malformed percent-encoding is a client error, not a server error
            return undefined;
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
        const message = STATUS_CODES[status] ?? 'Server error';

        // The message of the error is not sent, because it can expose internal details
        response.status(status).send(message);
    }

    #getErrorStatus(error: unknown): number
    {
        // Errors of Express and its body parsers carry the status to respond with (for example 400 or 413)
        if (error instanceof Error && 'status' in error && typeof error.status === 'number')
        {
            return error.status;
        }

        return 500;
    }

    #extractFqn(request: Request): string
    {
        const decodedFqn = decodeURIComponent(request.path.trim());

        return decodedFqn.substring(5).trim();
    }

    #extractVersion(request: Request): string | undefined
    {
        const versionString = request.headers[HeaderKeys.JITAR_PROCEDURE_VERSION];

        return Array.isArray(versionString) ? versionString[0] : versionString;
    }

    #extractQueryArguments(request: Request): Record<string, unknown>
    {
        const args: Record<string, unknown> = {};

        for (const [key, value] of Object.entries(request.query))
        {
            args[key] = value;
        }

        return args;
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
            response.setHeader(name, value);
        }

        const result = this.#transformResult(serverResponse);

        return response.send(result);
    }

    #transformStatus(serverResponse: ServerResponse): number
    {
        if (serverResponse.headers.location !== undefined)
        {
            return 302;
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
