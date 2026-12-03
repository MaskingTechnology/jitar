
import { describe, expect, it } from 'vitest';

import { ModuleNotLoaded } from '../../src';

import { MODULE_LOCATORS, MODULES } from './fixtures';

const moduleLocator = MODULE_LOCATORS.REMOTE;

describe('modules/RemoteModuleLocator', () =>
{
    describe('.locate(filename)', () =>
    {
        it('should throw an error because remote module loading is not allowed', () =>
        {
            const run = () => moduleLocator.locate(MODULES.INPUTS.MODULE);

            expect(run).toThrow(new ModuleNotLoaded(MODULES.INPUTS.MODULE, MODULES.OUTPUTS.REMOTE_ERROR_CAUSE));
        });
    });
});
