
import { ModuleNotLoaded } from '@jitar/sourcing';
import type { Module, ModuleImporter } from '@jitar/sourcing';

import { MODULES } from './modules.fixture';

class MockModuleImporter implements ModuleImporter
{
    async import(filename: string): Promise<Module>
    {
        const module = MODULES[filename];

        if (module === undefined)
        {
            throw new ModuleNotLoaded(filename, undefined);
        }

        return module;
    }
}

export const moduleImporter = new MockModuleImporter();
