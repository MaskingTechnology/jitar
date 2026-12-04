
import { BadRequest, Forbidden, NotFound, NotImplemented, PaymentRequired, ServiceUnavailable, Teapot, Unauthorized } from '@jitar/errors';
import { Request, type Response, StatusCodes, Version, VersionParser } from '@jitar/execution';
import type { Logger } from '@jitar/logging';
import type { MiddlewareManager } from '@jitar/middleware';
import { LocalGateway, type LocalProxy, LocalWorker, type RemoteWorkerBuilder, type State, States } from '@jitar/services';
import type { File } from '@jitar/sourcing';

import LifecycleStates, { type LifecycleState } from '../definitions/LifecycleStates';
import RunnerMiddleware from '../RunnerMiddleware';
import Runtime from '../Runtime';

import ContentTypes, { type ContentType } from './definitions/ContentTypes';

import InvalidProcedureName from './errors/InvalidProcedureName';
import InvalidWorkerState from './errors/InvalidWorkerState';
import LocalGatewayNotAvailable from './errors/LocalGatewayNotAvailable';
import MissingProcedureName from './errors/MissingProcedureName';
import ServerNotStarted from './errors/ServerNotStarted';
import ServerRestartNotSupported from './errors/ServerRestartNotSupported';
import StartingServerFailed from './errors/StartingServerFailed';
import StoppingServerFailed from './errors/StoppingServerFailed';

import type AddWorkerRequest from './types/AddWorkerRequest';
import type ProvideRequest from './types/ProvideRequest';
import type RemoveWorkerRequest from './types/RemoveWorkerRequest';
import type ReportWorkerRequest from './types/ReportWorkerRequest';
import type RunRequest from './types/RunRequest';
import type ServerResponse from './types/ServerResponse';

import type ResourceManager from './ResourceManager';

type Configuration =
{
    readonly proxy: LocalProxy;
    readonly remoteWorkerBuilder: RemoteWorkerBuilder;
    readonly resourceManager: ResourceManager;
    readonly middlewareManager: MiddlewareManager;
    readonly logger: Logger;
};

export default class Server extends Runtime
{
    readonly #proxy: LocalProxy;
    readonly #remoteWorkerBuilder: RemoteWorkerBuilder;
    readonly #resourceManager: ResourceManager;
    readonly #middlewareManager: MiddlewareManager;

    readonly #logger: Logger;
    readonly #versionParser = new VersionParser();

    #state: LifecycleState = LifecycleStates.CREATED;

    constructor(configuration: Configuration)
    {
        super();

        this.#proxy = configuration.proxy;
        this.#remoteWorkerBuilder = configuration.remoteWorkerBuilder;
        this.#resourceManager = configuration.resourceManager;
        this.#middlewareManager = configuration.middlewareManager;

        this.#logger = configuration.logger;
    }

    get proxy() { return this.#proxy; }

    get state() { return this.#state; }

    getTrustKey(): string | undefined
    {
        return this.#proxy.trustKey;
    }

    async start(): Promise<void>
    {
        // The lifecycle is one-shot: stopping (or a failed start or stop) clears what the builder configured
        if (this.#state === LifecycleStates.STOPPED)
        {
            throw new ServerRestartNotSupported();
        }

        if (this.#state !== LifecycleStates.CREATED)
        {
            return;
        }

        this.#state = LifecycleStates.STARTING;

        try
        {
            await this.#setUp();

            this.#state = LifecycleStates.STARTED;

            this.#logger.info(`Server started at ${this.#proxy.url}`);

            if (this.#proxy.runner instanceof LocalWorker)
            {
                this.#logger.info('RPC procedures:', this.#proxy.runner.getProcedureNames());
            }
        }
        catch (error: unknown)
        {
            this.#state = LifecycleStates.STOPPED;

            throw new StartingServerFailed(error);
        }
    }

    async stop(): Promise<void>
    {
        if (this.#state !== LifecycleStates.STARTED)
        {
            return;
        }

        this.#state = LifecycleStates.STOPPING;

        try
        {
            await this.#tearDown();

            this.#logger.info('Server stopped');
        }
        catch (error: unknown)
        {
            throw new StoppingServerFailed(error);
        }
        finally
        {
            this.#state = LifecycleStates.STOPPED;
        }
    }

    async getHealth(): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const health = await this.#proxy.getHealth();

            this.#logger.debug('Got health');

            return this.#respondHealth(health);
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.error(`Failed to get health (${message})`);

            return this.#respondError(error);
        }
    }

    async isHealthy(): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const healthy = await this.#proxy.isHealthy();

            this.#logger.debug('Got health status');

            return this.#respondHealthStatus(healthy);
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.error(`Failed to get health status (${message})`);

            return this.#respondError(error);
        }
    }

    async provide(provideRequest: ProvideRequest): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const file = await this.#proxy.provide(provideRequest.filename);

            const fileInfo = file.path !== provideRequest.filename
                ? `${provideRequest.filename} => ${file.path}`
                : provideRequest.filename;

            this.#logger.info(`Provided file: ${fileInfo}`);

            return this.#respondFile(file);
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.warn(`Failed to provide file: ${provideRequest.filename} (${message})`);

            return this.#respondError(error);
        }
    }

    async run(runRequest: RunRequest): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const request = this.#transformRunRequest(runRequest);

            // Middleware is only executed on external requests.
            const response = await this.#middlewareManager.handle(request);

            this.#logger.info(`Ran request: ${request.fqn}`);

            return this.#respondRunResult(response);
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.error(`Failed run request: ${runRequest.fqn} (${message})`);

            return this.#respondError(error);
        }
    }

    async runInternal(request: Request): Promise<Response>
    {
        // Middleware is not executed on internal requests.
        return this.#proxy.run(request);
    }

    async addWorker(addRequest: AddWorkerRequest): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const gateway = this.#extractLocalGatewayFromProxy();

            const worker = this.#remoteWorkerBuilder.build(addRequest.url, addRequest.procedureNames, addRequest.trustKey);

            const id = await gateway.addWorker(worker);

            this.#logger.info(`Added worker: ${worker.url}`);

            return this.#respondSuccess({ id });
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.error(`Failed to add worker: ${addRequest.url} (${message})`);

            return this.#respondError(error);
        }
    }

    async reportWorker(reportRequest: ReportWorkerRequest): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const state = this.#parseState(reportRequest.state);

            const gateway = this.#extractLocalGatewayFromProxy();

            await gateway.reportWorker(reportRequest.id, state, reportRequest.trustKey);

            this.#logger.debug(`Reported worker: ${reportRequest.id}`);

            return this.#respondSuccess();
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.error(`Failed to report worker: ${reportRequest.id} (${message})`);

            return this.#respondError(error);
        }
    }

    async removeWorker(removeRequest: RemoveWorkerRequest): Promise<ServerResponse>
    {
        try
        {
            this.#assureStarted();

            const gateway = this.#extractLocalGatewayFromProxy();

            await gateway.removeWorker(removeRequest.id, removeRequest.trustKey);

            this.#logger.info(`Removed worker: ${removeRequest.id}`);

            return this.#respondSuccess();
        }
        catch (error: unknown)
        {
            const message = error instanceof Error ? error.message : String(error);

            this.#logger.error(`Failed to remove worker: ${removeRequest.id} (${message})`);

            return this.#respondError(error);
        }
    }

    async #setUp(): Promise<void>
    {
        // Nothing is rolled back when a set up script fails, because it's unknown what the scripts did
        await this.#resourceManager.start();

        // Both starts are awaited before rolling back, so neither is still starting during the roll back
        const results = await Promise.allSettled(
        [
            this.#proxy.start(),
            this.#middlewareManager.start()
        ]);

        const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');

        if (failure !== undefined)
        {
            await this.#rollBackSetUp();

            throw failure.reason;
        }

        const runnerMiddleware = new RunnerMiddleware(this.#proxy);
        this.#middlewareManager.addMiddleware(runnerMiddleware);
    }

    async #tearDown(): Promise<void>
    {
        await Promise.all(
        [
            this.#middlewareManager.stop(),
            this.#proxy.stop()
        ]);

        await this.#resourceManager.stop();
    }

    async #rollBackSetUp(): Promise<void>
    {
        // Best effort: every step runs, even when an earlier one fails. Failures are only logged,
        // so the error that made the start fail is the one that gets reported.
        const componentResults = await Promise.allSettled(
        [
            this.#middlewareManager.stop(),
            this.#proxy.stop()
        ]);

        const resourceResults = await Promise.allSettled([this.#resourceManager.stop()]);

        const failures = [...componentResults, ...resourceResults].filter((result): result is PromiseRejectedResult => result.status === 'rejected');

        for (const failure of failures)
        {
            const message = failure.reason instanceof Error ? failure.reason.message : String(failure.reason);

            this.#logger.warn(`Failed to roll back the server start (${message})`);
        }
    }

    #transformRunRequest(request: RunRequest): Request
    {
        const fqn = this.#validateFqn(request.fqn);
        const version = this.#parseVersion(request.version);
        const args = this.#mapArguments(request.args);
        const headers = this.#mapHeaders(request.headers);

        return new Request(fqn, version, args, headers, request.mode);
    }

    #validateFqn(fqn: string): string
    {
        if (fqn.length === 0)
        {
            throw new MissingProcedureName();
        }

        if (fqn.includes('..'))
        {
            throw new InvalidProcedureName(fqn);
        }

        return fqn;
    }

    #parseVersion(version?: string): Version
    {
        if (typeof version !== 'string')
        {
            return Version.DEFAULT;
        }

        return this.#versionParser.parse(version);
    }

    #mapArguments(args: Record<string, unknown>): Map<string, unknown>
    {
        return new Map<string, unknown>(Object.entries(args));
    }

    #mapHeaders(headers: Record<string, string>): Map<string, string>
    {
        const map = new Map<string, string>();

        for (const [key, value] of Object.entries(headers))
        {
            if (value === undefined)
            {
                continue;
            }

            const lowerKey = key.toLowerCase();
            const stringValue = value.toString();

            map.set(lowerKey, stringValue);
        }

        return map;
    }

    #parseState(state: string): State
    {
        const states = Object.values(States) as string[];

        if (states.includes(state) === false)
        {
            throw new InvalidWorkerState(state);
        }

        return state as State;
    }

    #respondHealth(health: Map<string, boolean>): ServerResponse
    {
        const result = Object.fromEntries(health);
        const contentType = ContentTypes.JSON;
        const headers = {};
        const status = StatusCodes.OK;

        return { result, contentType, headers, status };
    }

    #respondHealthStatus(healthy: boolean): ServerResponse
    {
        const result = healthy;
        const contentType = ContentTypes.BOOLEAN;
        const headers = {};
        const status = StatusCodes.OK;

        return { result, contentType, headers, status };
    }

    #respondFile(file: File): ServerResponse
    {
        const result = file.content;
        const contentType = file.type;
        const headers = {};
        const status = StatusCodes.OK;

        return { result, contentType, headers, status };
    }

    #respondRunResult(response: Response): ServerResponse
    {
        const result = response.result instanceof Error ? response.result.message : response.result;
        const contentType = this.#determineContentType(result);
        const headers = this.#toHeaderRecord(response.headers);
        const status = response.status;

        return { result, contentType, headers, status };
    }

    #respondError(error: unknown): ServerResponse
    {
        const result = error instanceof Error ? error.message : String(error);
        const contentType = this.#determineContentType(result);
        const headers = {};
        const status = this.#determineStatusCode(error);

        return { result, contentType, headers, status };
    }

    #respondSuccess(result?: unknown): ServerResponse
    {
        const contentType = this.#determineContentType(result);
        const headers = {};
        const status = StatusCodes.OK;

        return { result, contentType, headers, status };
    }

    #determineContentType(content: unknown): ContentType
    {
        if (content === undefined) return ContentTypes.UNDEFINED;
        if (content === null) return ContentTypes.NULL;

        switch (typeof content)
        {
            case 'boolean': return ContentTypes.BOOLEAN;
            case 'number': return ContentTypes.NUMBER;
            case 'object': return ContentTypes.JSON;
            default: return ContentTypes.TEXT;
        }
    }

    #toHeaderRecord(headers: Map<string, string>): Record<string, string>
    {
        return Object.fromEntries(headers);
    }

    #determineStatusCode(error: unknown): number
    {
        if (error instanceof BadRequest) return StatusCodes.BAD_REQUEST;
        if (error instanceof Forbidden) return StatusCodes.FORBIDDEN;
        if (error instanceof NotFound) return StatusCodes.NOT_FOUND;
        if (error instanceof NotImplemented) return StatusCodes.NOT_IMPLEMENTED;
        if (error instanceof PaymentRequired) return StatusCodes.PAYMENT_REQUIRED;
        if (error instanceof ServiceUnavailable) return StatusCodes.SERVICE_UNAVAILABLE;
        if (error instanceof Teapot) return StatusCodes.TEAPOT;
        if (error instanceof Unauthorized) return StatusCodes.UNAUTHORIZED;

        return StatusCodes.SERVER_ERROR;
    }

    #extractLocalGatewayFromProxy(): LocalGateway
    {
        const runner = this.#proxy.runner;

        if ((runner instanceof LocalGateway) === false)
        {
            throw new LocalGatewayNotAvailable();
        }

        return runner;
    }

    #assureStarted(): void
    {
        // Before starting (and after stopping) the middleware chain has no runner, so requests would seem to succeed
        if (this.#state !== LifecycleStates.STARTED)
        {
            throw new ServerNotStarted();
        }
    }
}
