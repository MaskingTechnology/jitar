
import type { Request, Response } from '@jitar/execution';
import type { File } from '@jitar/sourcing';

import type ProviderService from '../ProviderService';
import type RunnerService from '../RunnerService';
import StateManager from '../common/StateManager';
import type { State } from '../common/definitions/States';

type Configuration =
{
    readonly url: string;
    readonly provider: ProviderService;
    readonly runner: RunnerService;
};

export default class LocalProxy implements ProviderService, RunnerService
{
    readonly #url: string;
    readonly #provider: ProviderService;
    readonly #runner: RunnerService;

    readonly #stateManager = new StateManager();

    constructor(configuration: Configuration)
    {
        this.#url = configuration.url;
        this.#provider = configuration.provider;
        this.#runner = configuration.runner;
    }

    get url() { return this.#url; }

    get state() { return this.#stateManager.state; }

    get trustKey() { return this.#runner.trustKey; }

    get provider() { return this.#provider; }

    get runner() { return this.#runner; }

    async start(): Promise<void>
    {
        return this.#stateManager.start(async () =>
        {
            try
            {
                // Both starts are awaited, so neither is still starting when they're stopped
                const results = await Promise.allSettled(
                [
                    this.#provider.start(),
                    this.#runner.start()
                ]);

                const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');

                if (failure !== undefined)
                {
                    throw failure.reason;
                }

                await this.updateState();
            }
            catch (error: unknown)
            {
                // Stopping a service that didn't start does nothing, so both can be stopped.
                // A stop failure is ignored, so the start error is rethrown.
                await Promise.allSettled([this.#stopServices()]);

                throw error;
            }
        });
    }

    async stop(): Promise<void>
    {
        return this.#stateManager.stop(() => this.#stopServices());
    }

    async #stopServices(): Promise<void>
    {
        // Both services get stopped, even when one of them fails
        const results = await Promise.allSettled(
        [
            this.#runner.stop(),
            this.#provider.stop()
        ]);

        const failure = results.find((result): result is PromiseRejectedResult => result.status === 'rejected');

        if (failure !== undefined)
        {
            throw failure.reason;
        }
    }

    async isHealthy(): Promise<boolean>
    {
        const [providerHealthy, runnerHealthy] = await Promise.all([
            this.#provider.isHealthy(),
            this.#runner.isHealthy()
        ]);

        return providerHealthy && runnerHealthy;
    }

    async getHealth(): Promise<Map<string, boolean>>
    {
        const [providerHealth, runnerHealth] = await Promise.all([
            this.#provider.getHealth(),
            this.#runner.getHealth()
        ]);

        return new Map([...providerHealth, ...runnerHealth]);
    }

    async updateState(): Promise<State>
    {
        const healthy = await this.isHealthy();

        return this.#stateManager.setAvailability(healthy);
    }

    provide(filename: string): Promise<File>
    {
        return this.#provider.provide(filename);
    }

    getProcedureNames(): string[]
    {
        return this.#runner.getProcedureNames();
    }

    hasProcedure(fqn: string): boolean
    {
        return this.#runner.hasProcedure(fqn);
    }

    run(request: Request): Promise<Response>
    {
        return this.#runner.run(request);
    }
}
