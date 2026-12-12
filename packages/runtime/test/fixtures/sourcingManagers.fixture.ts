
import { File, FileNotFound, LocalSourcingManager, ModuleNotLoaded, type Module } from '@jitar/sourcing';

import { ASSETS } from './assets.fixture';
import { MODULES } from './modules.fixture';

// Records every import and fork, and serves modules from the MODULES fixture and files from the ASSETS fixture
// instead of the file system.
export class MemorySourcingManager extends LocalSourcingManager
{
    #imported: string[] = [];
    #forked: string[] = [];

    constructor()
    {
        super('./');
    }

    get imported(): string[]
    {
        return this.#imported;
    }

    get forked(): string[]
    {
        return this.#forked;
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

    async glob(...patterns: string[]): Promise<string[]>
    {
        return patterns.flatMap(pattern => ASSETS.PATTERNS[pattern] ?? []);
    }

    async read(path: string): Promise<File>
    {
        const file = ASSETS.FILES[path];

        if (file === undefined)
        {
            throw new FileNotFound(path);
        }

        return file;
    }

    fork(path: string): MemorySourcingManager
    {
        this.#forked.push(path);

        return this;
    }

    clear(): void
    {
        this.#imported = [];
        this.#forked = [];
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
