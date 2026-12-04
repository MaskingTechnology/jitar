
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';
import { FileNotFound } from '@jitar/sourcing';

import States from '../../src/common/definitions/States';

import { FILENAMES, FILES, HEALTH_CHECKS, LOCAL_REPOSITORIES, VALUES } from './fixtures';

const fileRepository = LOCAL_REPOSITORIES.FILE;
const webRepository = LOCAL_REPOSITORIES.WEB;

describe('repository/LocalRepository', () =>
{
    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = fileRepository.url;

            expect(url).toBe(VALUES.URL);
        });
    });

    describe('.start()', () =>
    {
        it('should be available when healthy', async () =>
        {
            const startingRepository = LOCAL_REPOSITORIES.STARTING;

            await startingRepository.start();

            expect(startingRepository.state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when not healthy', async () =>
        {
            const unhealthyRepository = LOCAL_REPOSITORIES.UNHEALTHY;

            await unhealthyRepository.start();

            expect(unhealthyRepository.state).toBe(States.UNAVAILABLE);
        });

        it('should be stopped and rethrow when the health check fails', async () =>
        {
            const failingStartRepository = LOCAL_REPOSITORIES.FAILING_START;

            const promise = failingStartRepository.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStartRepository.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should be stopped', async () =>
        {
            const stoppingRepository = LOCAL_REPOSITORIES.STOPPING;

            await stoppingRepository.stop();

            expect(stoppingRepository.state).toBe(States.STOPPED);
        });

        it('should be stopped and rethrow when the health manager fails to stop', async () =>
        {
            const failingStopRepository = LOCAL_REPOSITORIES.FAILING_STOP;

            const promise = failingStopRepository.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStopRepository.state).toBe(States.STOPPED);
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should tell it is healthy when its health manager is healthy', async () =>
        {
            const healthy = await fileRepository.isHealthy();

            expect(healthy).toBeTruthy();
        });

        it('should tell it is not healthy when its health manager is not healthy', async () =>
        {
            const healthy = await LOCAL_REPOSITORIES.UNHEALTHY.isHealthy();

            expect(healthy).toBeFalsy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get the health of its health manager', async () =>
        {
            const health = await fileRepository.getHealth();

            expect(health).toEqual(HEALTH_CHECKS.HEALTHY);
        });
    });

    describe('.provide(filename)', () =>
    {
        it('should provide an existing file', async () =>
        {
            const promise = fileRepository.provide(FILENAMES.PNG);

            await expect(promise).resolves.toEqual(FILES.PNG);
        });

        it('should not provide a non-existing file', async () =>
        {
            const promise = fileRepository.provide(FILENAMES.NON_EXISTING);

            await expect(promise).rejects.toEqual(new FileNotFound(FILENAMES.NON_EXISTING));
        });

        it('should provide the index file of a directory', async () =>
        {
            const promise = fileRepository.provide(FILENAMES.DIR);

            await expect(promise).resolves.toEqual(FILES.DIR_HTML);
        });

        it('should provide the index file of a directory ending with a slash', async () =>
        {
            const promise = fileRepository.provide(FILENAMES.DIR_SLASH);

            await expect(promise).resolves.toEqual(FILES.DIR_HTML);
        });

        it('should provide the root index file for the root path', async () =>
        {
            const rootPromise = fileRepository.provide(FILENAMES.ROOT);
            const emptyPromise = fileRepository.provide(FILENAMES.EMPTY);

            await expect(rootPromise).resolves.toEqual(FILES.HTML);
            await expect(emptyPromise).resolves.toEqual(FILES.HTML);
        });

        it('should provide the configured index file for the root path', async () =>
        {
            const promise = LOCAL_REPOSITORIES.CUSTOM_INDEX.provide(FILENAMES.ROOT);

            await expect(promise).resolves.toEqual(FILES.HOME);
        });

        it('should provide the fallback file when the file is not found', async () =>
        {
            const promise = webRepository.provide(FILENAMES.NON_EXISTING);

            await expect(promise).resolves.toEqual(FILES.HTML);
        });

        it('should not provide the fallback file when it is not an asset', async () =>
        {
            const promise = LOCAL_REPOSITORIES.MISSING_FALLBACK.provide(FILENAMES.NON_EXISTING);

            await expect(promise).rejects.toEqual(new FileNotFound(FILENAMES.NON_EXISTING));
        });
    });
});
