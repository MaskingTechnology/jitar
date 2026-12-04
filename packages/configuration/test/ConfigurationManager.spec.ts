
import { describe, expect, it } from 'vitest';

import { configurationManager, CONFIGURATIONS, FILENAMES } from './fixtures';

describe('ConfigurationManager', () =>
{
    // The building details are tested in the runtime and service builder specs,
    // so these tests only verify that the manager is wired to the file manager.
    // The .configureEnvironment(filename) method is not tested, because dotenv
    // reads the file system directly (see environment/Configurator.spec.ts).

    describe('.getRuntimeConfiguration(filename)', () =>
    {
        it('should read the default runtime configuration file when no filename is given', async () =>
        {
            const promise = configurationManager.getRuntimeConfiguration();

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.RUNTIME);
        });
    });

    describe('.getServiceConfiguration(filename)', () =>
    {
        it('should read the given service configuration file', async () =>
        {
            const promise = configurationManager.getServiceConfiguration(FILENAMES.SERVICE);

            await expect(promise).resolves.toEqual(CONFIGURATIONS.OUTPUT.SERVICE);
        });
    });
});
