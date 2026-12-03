
import { describe, expect, it } from 'vitest';

import { ModuleNotLoaded } from '../../src';

import { MODULE_RESOLVERS, MODULES } from './fixtures';

const moduleResolver = MODULE_RESOLVERS.REMOTE;

describe('modules/RemoteModuleResolver', () =>
{
    describe('.resolve(specifier)', () =>
    {
        it('should throw an error because remote module loading is not allowed', () =>
        {
            const run = () => moduleResolver.resolve(MODULES.INPUTS.MODULE);

            expect(run).toThrow(new ModuleNotLoaded(MODULES.INPUTS.MODULE, MODULES.OUTPUTS.REMOTE_ERROR_CAUSE));
        });
    });
});
