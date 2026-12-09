
import type { Request, Response } from '@jitar/execution';
import type { HealthManager } from '@jitar/health';

import StateManager from '../common/StateManager';
import type { State } from '../common/definitions/States';
import TrustKeyComparer from '../common/utils/TrustKeyComparer';
import type Worker from '../worker/Worker';

import type Gateway from './Gateway';
import type WorkerManager from './WorkerManager';

import InvalidTrustKey from './errors/InvalidTrustKey';

type Configuration =
{
    readonly url: string;
    readonly trustKey?: string;
    readonly healthManager: HealthManager;
    readonly workerManager: WorkerManager;
};

export default class LocalGateway implements Gateway
{
    readonly #url: string;
    readonly #trustKey?: string;
    readonly #healthManager: HealthManager;
    readonly #workerManager: WorkerManager;

    readonly #stateManager = new StateManager();
    readonly #trustKeyComparer = new TrustKeyComparer();

    constructor(configuration: Configuration)
    {
        this.#url = configuration.url;
        this.#trustKey = configuration.trustKey;
        this.#healthManager = configuration.healthManager;
        this.#workerManager = configuration.workerManager;
    }

    get url() { return this.#url; }

    get state() { return this.#stateManager.state; }

    get trustKey() { return this.#trustKey; }

    async start(): Promise<void>
    {
        return this.#stateManager.start(async () =>
        {
            try
            {
                await this.#healthManager.start();

                this.#workerManager.start();

                await this.updateState();
            }
            catch (error: unknown)
            {
                // Stopping a manager that didn't start does nothing, so both can be stopped
                await Promise.allSettled([this.#stopManagers()]);

                throw error;
            }
        });
    }

    async stop(): Promise<void>
    {
        return this.#stateManager.stop(() => this.#stopManagers());
    }

    async #stopManagers(): Promise<void>
    {
        await this.#workerManager.stop();

        await this.#healthManager.stop();
    }

    async isHealthy(): Promise<boolean>
    {
        return this.#healthManager.isHealthy();
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        return this.#healthManager.getHealth();
    }

    async updateState(): Promise<State>
    {
        const healthy = await this.isHealthy();

        return this.#stateManager.setAvailability(healthy);
    }

    async addWorker(worker: Worker): Promise<string>
    {
        if (this.#isInvalidTrustKey(worker.trustKey))
        {
            throw new InvalidTrustKey();
        }

        await worker.start();

        return this.#workerManager.addWorker(worker);
    }

    getWorker(id: string): Worker
    {
        return this.#workerManager.getWorker(id);
    }

    async reportWorker(id: string, state: State, trustKey?: string): Promise<void>
    {
        if (this.#isInvalidTrustKey(trustKey))
        {
            throw new InvalidTrustKey();
        }

        return this.#workerManager.reportWorker(id, state);
    }

    async removeWorker(id: string, trustKey?: string): Promise<void>
    {
        if (this.#isInvalidTrustKey(trustKey))
        {
            throw new InvalidTrustKey();
        }

        const worker = this.#workerManager.removeWorker(id);

        return worker.stop();
    }

    getProcedureNames(): string[]
    {
        return this.#workerManager.getProcedureNames();
    }

    hasProcedure(name: string): boolean
    {
        return this.#workerManager.hasProcedure(name);
    }

    async run(request: Request): Promise<Response>
    {
        return this.#workerManager.run(request);
    }

    #isInvalidTrustKey(trustKey?: string): boolean
    {
        return this.#trustKey !== undefined
            && this.#trustKeyComparer.equals(this.#trustKey, trustKey) === false;
    }
}
