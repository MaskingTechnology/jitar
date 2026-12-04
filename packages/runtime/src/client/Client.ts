
import type { ExecutionManager, Request, Response } from '@jitar/execution';
import type { HealthManager } from '@jitar/health';
import type { MiddlewareManager } from '@jitar/middleware';
import type { ScheduleManager } from '@jitar/scheduling';
import type { Serializer } from '@jitar/serialization';
import { LocalWorker, RemoteGateway, Remote, RequestPool } from '@jitar/services';

import ClientRestartNotSupported from './errors/ClientRestartNotSupported';
import StartingClientFailed from './errors/StartingClientFailed';
import StoppingClientFailed from './errors/StoppingClientFailed';

import LifecycleStates from '../definitions/LifecycleStates';
import type { LifecycleState } from '../definitions/LifecycleStates';
import RunnerMiddleware from '../RunnerMiddleware';
import Runtime from '../Runtime';

type Configuration =
{
    readonly remoteUrl: string;
    readonly remote: Remote;
    readonly healthManager: HealthManager;
    readonly middlewareManager: MiddlewareManager;
    readonly executionManager: ExecutionManager;
    readonly serializer: Serializer;
    readonly scheduleManager: ScheduleManager;
};

export default class Client extends Runtime
{
    readonly #worker: LocalWorker;
    readonly #middlewareManager: MiddlewareManager;

    readonly #requestPool = new RequestPool(this);

    #state: LifecycleState = LifecycleStates.CREATED;

    constructor(configuration: Configuration)
    {
        super();

        this.#worker = new LocalWorker({
            url: configuration.remoteUrl,
            gateway: new RemoteGateway({
                url: configuration.remoteUrl,
                remote: configuration.remote
            }),
            healthManager: configuration.healthManager,
            executionManager: configuration.executionManager,
            serializer: configuration.serializer,
            scheduleManager: configuration.scheduleManager
        });

        this.#middlewareManager = configuration.middlewareManager;
    }

    get worker() { return this.#worker; }

    get state() { return this.#state; }

    async start(): Promise<void>
    {
        // The lifecycle is one-shot: stopping (or a failed start or stop) clears what the builder configured
        if (this.#state === LifecycleStates.STOPPED)
        {
            throw new ClientRestartNotSupported();
        }

        if (this.#state !== LifecycleStates.CREATED)
        {
            return;
        }

        this.#state = LifecycleStates.STARTING;

        try
        {
            await this.#setUp();

            this.#requestPool.start();

            this.#state = LifecycleStates.STARTED;
        }
        catch (error: unknown)
        {
            this.#state = LifecycleStates.STOPPED;

            throw new StartingClientFailed(error);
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
            this.#requestPool.stop();

            await this.#tearDown();
        }
        catch (error: unknown)
        {
            throw new StoppingClientFailed(error);
        }
        finally
        {
            this.#state = LifecycleStates.STOPPED;
        }
    }

    getTrustKey(): string | undefined
    {
        return undefined;
    }

    run(request: Request): Promise<Response>
    {
        return this.#middlewareManager.handle(request);
    }

    async runInternal(request: Request): Promise<Response>
    {
        return this.#requestPool.run(request);
    }

    async #setUp(): Promise<void>
    {
        // Both starts are awaited before rolling back, so neither is still starting during the roll back
        const results = await Promise.allSettled(
        [
            this.#worker.start(),
            this.#middlewareManager.start()
        ]);

        const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');

        if (failure !== undefined)
        {
            await this.#rollBackSetUp();

            throw failure.reason;
        }

        const runnerMiddleware = new RunnerMiddleware(this.#worker);
        this.#middlewareManager.addMiddleware(runnerMiddleware);
    }

    async #tearDown(): Promise<void>
    {
        await Promise.all(
        [
            this.#middlewareManager.stop(),
            this.#worker.stop()
        ]);
    }

    async #rollBackSetUp(): Promise<void>
    {
        // Best effort: both stops run, even when one fails. Failures are ignored (the client has no logger),
        // so the error that made the start fail is the one that gets reported.
        await Promise.allSettled(
        [
            this.#middlewareManager.stop(),
            this.#worker.stop()
        ]);
    }
}
