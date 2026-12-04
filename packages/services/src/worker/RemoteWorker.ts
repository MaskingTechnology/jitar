
import type { Request, Response } from '@jitar/execution';

import type Remote from '../common/Remote';
import ReportedStateManager from '../common/ReportedStateManager';
import States from '../common/definitions/States';
import type { State } from '../common/definitions/States';

import type Worker from './Worker';

type Configuration =
{
    readonly url: string;
    readonly trustKey?: string;
    readonly procedureNames: Set<string>;
    readonly remote: Remote;
    readonly unavailableThreshold?: number;
    readonly stoppedThreshold?: number;
};

export default class RemoteWorker implements Worker
{
    #id?: string;

    readonly #url: string;
    readonly #trustKey?: string;
    readonly #procedureNames: Set<string>;
    readonly #remote: Remote;
    readonly #stateManager: ReportedStateManager;

    #connected = false;

    constructor(configuration: Configuration)
    {
        this.#url = configuration.url;
        this.#trustKey = configuration.trustKey;
        this.#procedureNames = new Set(configuration.procedureNames);
        this.#remote = configuration.remote;
        this.#stateManager = new ReportedStateManager(configuration.unavailableThreshold, configuration.stoppedThreshold);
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
            await this.#remote.connect();

            this.#connected = true;

            // A worker registers when it is ready, so its registration counts as its first report.
            // Otherwise the gateway can't route to it until its first scheduled report.
            this.#stateManager.report(States.AVAILABLE);
        });
    }

    async stop(): Promise<void>
    {
        // A worker that stops reporting gets the stopped state from its updates, while its remote is still connected
        if (this.#stateManager.isStopped())
        {
            return this.#disconnect();
        }

        return this.#stateManager.stop(() => this.#disconnect());
    }

    async #disconnect(): Promise<void>
    {
        if (this.#connected === false)
        {
            return;
        }

        await this.#remote.disconnect();

        this.#connected = false;
    }

    getProcedureNames(): string[]
    {
        return [...this.#procedureNames.values()];
    }

    hasProcedure(name: string): boolean
    {
        return this.#procedureNames.has(name);
    }

    isHealthy(): Promise<boolean>
    {
        return this.#remote.isHealthy();
    }

    getHealth(): Promise<Map<string, boolean>>
    {
        return this.#remote.getHealth();
    }

    isAvailable(): boolean
    {
        return this.#stateManager.isAvailable();
    }

    async updateState(): Promise<State>
    {
        return this.#stateManager.update();
    }

    async reportState(state: State): Promise<void>
    {
        this.#stateManager.report(state);
    }

    run(request: Request): Promise<Response>
    {
        return this.#remote.run(request);
    }
}
