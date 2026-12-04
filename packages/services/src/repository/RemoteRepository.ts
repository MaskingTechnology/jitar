
import type { File } from '@jitar/sourcing';

import type Remote from '../common/Remote';
import StateManager from '../common/StateManager';
import type { State } from '../common/definitions/States';

import type Repository from './Repository';

type Configuration =
{
    readonly url: string;
    readonly remote: Remote;
};

export default class RemoteRepository implements Repository
{

    readonly #url: string;
    readonly #remote: Remote;

    readonly #stateManager = new StateManager();
    
    constructor(configuration: Configuration)
    {
        this.#url = configuration.url;
        this.#remote = configuration.remote;
    }
    
    get url() { return this.#url; }

    get state() { return this.#stateManager.state; }

    async start(): Promise<void>
    {
        return this.#stateManager.start(async () =>
        {
            await this.#remote.connect();

            await this.updateState();
        });
    }

    async stop(): Promise<void>
    {
        return this.#stateManager.stop(async () =>
        {
            await this.#remote.disconnect();
        });
    }

    isHealthy(): Promise<boolean>
    {
        return this.#remote.isHealthy();
    }

    getHealth(): Promise<Map<string, boolean>>
    {
        return this.#remote.getHealth();
    }

    async updateState(): Promise<State>
    {
        const healthy = await this.isHealthy();

        return this.#stateManager.setAvailability(healthy);
    }

    provide(filename: string): Promise<File>
    {
        return this.#remote.provide(filename);
    }
}
