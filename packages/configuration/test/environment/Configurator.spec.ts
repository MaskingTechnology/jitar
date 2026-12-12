
import { describe, expect, it } from 'vitest';

import { EnvironmentFileNotFound, EnvironmentFileNotLoaded } from '../../src/environment';

import { configurator, FILENAMES } from './fixtures';

describe('environment/Configurator', () =>
{
    // Loading an existing file is not tested, because dotenv
    // reads it directly from the file system.

    describe('.configure(filename)', () =>
    {
        it('should not load anything when no filename is given', async () =>
        {
            const promise = configurator.configure();

            await expect(promise).resolves.toBeUndefined();
        });

        it('should throw EnvironmentFileNotFound when the given environment file does not exist', async () =>
        {
            const promise = configurator.configure(FILENAMES.MISSING);

            await expect(promise).rejects.toEqual(new EnvironmentFileNotFound(FILENAMES.MISSING));
        });

        it('should throw EnvironmentFileNotLoaded when the given environment file cannot be loaded', async () =>
        {
            const promise = configurator.configure(FILENAMES.UNLOADABLE);

            // The load error is system specific, so only the type of the cause is checked.
            await expect(promise).rejects.toThrow(new EnvironmentFileNotLoaded(FILENAMES.UNLOADABLE, undefined));
            await expect(promise).rejects.toHaveProperty('cause', expect.any(Error));
        });
    });
});
