
import { LocalSourcingManager, ModuleNotLoaded, type Module } from '@jitar/sourcing';

import { MODULES } from './modules.fixture';

// Records every import and serves modules from the MODULES fixture instead of the file system.
export class MemorySourcingManager extends LocalSourcingManager
{
    #imported: string[] = [];

    constructor()
    {
        super('./');
    }

    get imported(): string[]
    {
        return this.#imported;
    }

    async import(specifier: string): Promise<Module>
    {
        this.#imported.push(specifier);

        const module = MODULES[specifier];

        if (module === undefined)
        {
            throw new ModuleNotLoaded(specifier, undefined);
        }

        return module;
    }

    fork(): MemorySourcingManager
    {
        return this;
    }

    clear(): void
    {
        this.#imported = [];
    }
}

export const SOURCING_MANAGERS =
{
    MEMORY: new MemorySourcingManager(),

    // Own instances, so the imports of a failing start can be asserted without the imports of other tests
    START_ROLLBACK: new MemorySourcingManager(),
    SET_UP_FAILING: new MemorySourcingManager(),
    DOUBLE_START: new MemorySourcingManager(),
    DOUBLE_STOP: new MemorySourcingManager()
};
