
import { describe, expect, it } from 'vitest';

import { ModuleNotLoaded } from '../../src';

import { IMPORT_MANAGERS, MODULES } from './fixtures';

const importManager = IMPORT_MANAGERS.TEST;

describe('modules/ImportManager', () =>
{
    describe('.import(filename)', () =>
    {
        it('should import the module from the located location', async () =>
        {
            const module = await importManager.import(MODULES.INPUTS.MODULE);

            expect(module.name).toBe(MODULES.OUTPUTS.MODULE_NAME);
        });

        it('should import a module from a nested location', async () =>
        {
            const module = await importManager.import(MODULES.INPUTS.NESTED_MODULE);

            expect(module.name).toBe(MODULES.OUTPUTS.NESTED_MODULE_NAME);
        });

        it('should throw an error with the cause when the module fails to load', async () =>
        {
            const promise = importManager.import(MODULES.INPUTS.FAULTY_MODULE);

            await expect(promise).rejects.toEqual(new ModuleNotLoaded(MODULES.OUTPUTS.FAULTY_MODULE_URL, MODULES.OUTPUTS.FAULTY_MODULE_ERROR));
        });

        it('should throw an error when the module does not exist', async () =>
        {
            const promise = importManager.import(MODULES.INPUTS.NON_EXISTING_MODULE);

            // The cause is a Node.js error with a machine specific message, so only the error itself is checked.
            await expect(promise).rejects.toThrow(new ModuleNotLoaded(MODULES.OUTPUTS.NON_EXISTING_MODULE_URL, undefined));
            await expect(promise).rejects.toBeInstanceOf(ModuleNotLoaded);
        });
    });
});
