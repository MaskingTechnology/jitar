
import { NotFound } from '@jitar/errors';
import { type ExecutionManager, type Implementation, ProcedureNotFound, Request, Response } from '@jitar/execution';
import type { HealthManager } from '@jitar/health';
import type { ScheduleManager, ScheduledTask } from '@jitar/scheduling';
import type { Serializer } from '@jitar/serialization';

import StateManager from '../common/StateManager';
import type { State } from '../common/definitions/States';
import TrustKeyComparer from '../common/utils/TrustKeyComparer';
import type Gateway from '../gateway/Gateway';

import type Worker from './Worker';

import HeaderKeys from './definitions/HeaderKeys';

import RequestNotTrusted from './errors/RequestNotTrusted';

const JITAR_DATA_ENCODING_KEY = 'X-Jitar-Data-Encoding';
const JITAR_DATA_ENCODING_VALUE = 'serialized';

type Configuration =
{
    readonly url: string;
    readonly trustKey?: string;
    readonly gateway?: Gateway;
    readonly registerAtGateway?: boolean;
    readonly reportInterval?: number;
    readonly executionManager: ExecutionManager;
    readonly serializer: Serializer;
    readonly healthManager: HealthManager;
    readonly scheduleManager: ScheduleManager;
};

export default class LocalWorker implements Worker
{
    #id: string | undefined;

    readonly #url: string;
    readonly #trustKey?: string;
    readonly #gateway?: Gateway;
    readonly #registerAtGateway: boolean;
    readonly #executionManager: ExecutionManager;
    readonly #serializer: Serializer;
    readonly #healthManager: HealthManager;
    readonly #reportTask: ScheduledTask;

    readonly #stateManager = new StateManager();
    readonly #trustKeyComparer = new TrustKeyComparer();

    constructor(configuration: Configuration)
    {
        this.#url = configuration.url;
        this.#trustKey = configuration.trustKey;
        this.#gateway = configuration.gateway;
        this.#registerAtGateway = configuration.registerAtGateway === true;

        this.#executionManager = configuration.executionManager;
        this.#serializer = configuration.serializer;
        this.#healthManager = configuration.healthManager;

        const scheduleManager = configuration.scheduleManager;
        this.#reportTask = scheduleManager.create(() => this.#report(), configuration.reportInterval);
    }

    // Typed, because without it the getter takes the type of the setter's parameter (string)
    get id(): string | undefined { return this.#id; }

    set id(id: string) { this.#id = id; }

    get state() { return this.#stateManager.state; }

    get url() { return this.#url; }

    get trustKey() { return this.#trustKey; }

    async start(): Promise<void>
    {
        return this.#stateManager.start(async () =>
        {
            try
            {
                await this.#startDependencies();

                await this.updateState();
            }
            catch (error: unknown)
            {
                // Stopping a dependency that didn't start does nothing, so all can be stopped.
                // The start error is the one to report, so a failing stop is ignored.
                await Promise.allSettled([this.#stopDependencies()]);

                throw error;
            }
        });
    }

    async stop(): Promise<void>
    {
        return this.#stateManager.stop(() => this.#stopDependencies());
    }

    async #startDependencies(): Promise<void>
    {
        // Both starts are awaited, so neither is still starting when they're stopped after a failure
        const results = await Promise.allSettled(
        [
            this.#executionManager.start(),
            this.#healthManager.start()
        ]);

        const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');

        if (failure !== undefined)
        {
            throw failure.reason;
        }

        if (this.#gateway === undefined)
        {
            return;
        }

        await this.#gateway.start();

        if (this.#registerAtGateway)
        {
            this.#id = await this.#gateway.addWorker(this);

            this.#reportTask.start();
        }
    }

    async #stopDependencies(): Promise<void>
    {
        await this.#deregister();

        // Everything gets stopped, even when one of them fails
        const results = await Promise.allSettled(
        [
            this.#gateway?.stop(),
            this.#healthManager.stop(),
            this.#executionManager.stop()
        ]);

        const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');

        if (failure !== undefined)
        {
            throw failure.reason;
        }
    }

    getProcedureNames(): string[]
    {
        return this.#executionManager.getExposedProcedureNames();
    }

    hasProcedure(name: string): boolean
    {
        return this.#executionManager.hasExposedProcedure(name);
    }

    isHealthy(): Promise<boolean>
    {
        return this.#healthManager.isHealthy();
    }

    getHealth(): Promise<Map<string, boolean>>
    {
        return this.#healthManager.getHealth();
    }

    isAvailable(): boolean
    {
        return this.#stateManager.isAvailable();
    }

    async updateState(): Promise<State>
    {
        const healthy = await this.isHealthy();

        return this.#stateManager.setAvailability(healthy);
    }

    async reportState(state: State): Promise<void>
    {
        if (this.#gateway === undefined || this.#id === undefined)
        {
            return;
        }

        return this.#gateway.reportWorker(this.#id, state, this.#trustKey);
    }

    async run(request: Request): Promise<Response>
    {
        return this.#mustRunLocal(request)
            ? this.#runLocal(request)
            : this.#runRemote(request);
    }

    #mustRunLocal(request: Request): boolean
    {
        return this.#gateway === undefined
            || this.#executionManager.hasExposedProcedure(request.fqn);
    }

    async #runLocal(request: Request): Promise<Response>
    {
        const procedure = this.#executionManager.getProcedure(request.fqn);
        const implementation = procedure?.getImplementation(request.version);

        if (this.#procedureNotFound(implementation))
        {
            throw new ProcedureNotFound(request.fqn);
        }

        if (this.#requestNotTrusted(request, implementation as Implementation))
        {
            throw new RequestNotTrusted();
        }

        const dataEncoding = request.getHeader(JITAR_DATA_ENCODING_KEY);

        if (dataEncoding === JITAR_DATA_ENCODING_VALUE)
        {
            request = await this.#deserializeRequest(request);
        }

        request.removeHeader(JITAR_DATA_ENCODING_KEY);

        const response = await this.#executionManager.run(request);

        if (dataEncoding === JITAR_DATA_ENCODING_VALUE)
        {
            return this.#serializeResponse(response);
        }

        return response;
    }

    #procedureNotFound(implementation?: Implementation): boolean
    {
        return implementation === undefined
            || implementation.private;
    }

    #requestNotTrusted(request: Request, implementation: Implementation): boolean
    {
        // Public requests are always allowed
        if (implementation.public)
        {
            return false;
        }

        const trustKey = request.getHeader(HeaderKeys.JITAR_TRUST_KEY);

        return this.#trustKeyComparer.equals(this.#trustKey, trustKey) === false;
    }

    async #runRemote(request: Request): Promise<Response>
    {
        request = await this.#serializeRequest(request);

        request.setHeader(JITAR_DATA_ENCODING_KEY, JITAR_DATA_ENCODING_VALUE);

        if (this.#trustKey !== undefined)
        {
            request.setHeader(HeaderKeys.JITAR_TRUST_KEY, this.#trustKey);
        }

        const response = await (this.#gateway as Gateway).run(request);

        return this.#deserializeResponse(response);
    }

    async #serializeRequest(request: Request): Promise<Request>
    {
        const serializedArgs = new Map<string, unknown>();

        for (const [key, value] of request.args)
        {
            const serializedValue = await this.#serializer.serialize(value);

            serializedArgs.set(key, serializedValue);
        }

        return new Request(request.fqn, request.version, serializedArgs, request.headers, request.mode);
    }

    async #deserializeRequest(request: Request): Promise<Request>
    {
        const deserializedArgs = new Map<string, unknown>();

        for (const [key, value] of request.args)
        {
            const deserializedValue = await this.#serializer.deserialize(value);

            deserializedArgs.set(key, deserializedValue);
        }

        return new Request(request.fqn, request.version, deserializedArgs, request.headers, request.mode);
    }

    async #serializeResponse(response: Response): Promise<Response>
    {
        const serializedResult = await this.#serializer.serialize(response.result);

        return new Response(response.status, serializedResult, response.headers);
    }

    async #deserializeResponse(response: Response): Promise<Response>
    {
        const deserializedResult = await this.#serializer.deserialize(response.result);

        return new Response(response.status, deserializedResult, response.headers);
    }

    async #deregister(): Promise<void>
    {
        if (this.#gateway === undefined || this.#id === undefined)
        {
            return;
        }

        this.#reportTask.stop();

        try
        {
            await this.#gateway.removeWorker(this.#id, this.#trustKey);
        }
        catch
        {
            // Best-effort: the gateway is often already gone when a cluster shuts down,
            // and otherwise its monitor removes the worker once it stops reporting
        }
    }

    async #report(): Promise<void>
    {
        const state = await this.updateState();

        try
        {
            await this.reportState(state);
        }
        catch (error: unknown)
        {
            // The gateway forgets a worker when it restarts, or when the worker didn't report in time
            if (error instanceof NotFound === false || this.#gateway === undefined)
            {
                throw error;
            }

            this.#id = await this.#gateway.addWorker(this);

            // The gateway takes a registered worker as available, so it needs the actual state
            await this.reportState(state);
        }
    }
}
