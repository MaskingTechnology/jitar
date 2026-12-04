
import type { SourcingManager } from '@jitar/sourcing';

export default class ResourceManager
{
    readonly #sourcingManager: SourcingManager;
    readonly #setUpScripts: string[];
    readonly #tearDownScripts: string[];

    constructor(sourcingManager: SourcingManager, setUpScripts: string[] = [], tearDownScripts: string[] = [])
    {
        this.#sourcingManager = sourcingManager;
        this.#setUpScripts = setUpScripts;
        this.#tearDownScripts = tearDownScripts;
    }

    async start(): Promise<void>
    {
        return this.#runSetUpScripts();
    }

    async stop(): Promise<void>
    {
        return this.#runTearDownScripts();
    }

    #runSetUpScripts(): Promise<void>
    {
        return this.#runScripts(this.#setUpScripts);
    }

    #runTearDownScripts(): Promise<void>
    {
        return this.#runScripts(this.#tearDownScripts);
    }

    async #runScripts(scripts: string[]): Promise<void>
    {
        // The scripts run in parallel, in no specific order. Steps that depend on each other belong in one script.
        await Promise.all(scripts.map(script => this.#sourcingManager.import(script)));
    }
}
