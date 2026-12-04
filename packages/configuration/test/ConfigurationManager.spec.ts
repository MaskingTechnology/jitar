
import { describe, expect, it } from 'vitest';

import { EnvironmentFileNotFound } from '../src/environment';

import { configurationManager, CONFIGURATIONS, FILENAMES } from './fixtures';

describe('ConfigurationManager', () =>
{
    // The configuring and building details are tested in the environment, runtime
    // and service specs, so these tests only verify that the manager is wired to the
    // file manager. Loading an existing environment file is not tested, because
    // dotenv reads the file system directly (see environment/Configurator.spec.ts).

    describe('.configureEnvironment(filename)', () =>
    {
        it('should check the given environment file with the file manager', async () =>
        {
            const promise = configurationManager.configureEnvironment(FILENAMES.MISSING_ENVIRONMENT);

            await expect(promise).rejects.toEqual(new EnvironmentFileNotFound(FILENAMES.MISSING_ENVIRONMENT));
        });
    });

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
