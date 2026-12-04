
import { describe, expect, it } from 'vitest';

import { ServerError } from '@jitar/errors';
import { FileNotFound } from '@jitar/sourcing';

import States from '../../src/common/definitions/States';

import { FILENAMES, FILES, REMOTE_REPOSITORIES, REMOTES, VALUES } from './fixtures';

const generalRepository = REMOTE_REPOSITORIES.GENERAL;

describe('repository/RemoteRepository', () =>
{
    describe('.url', () =>
    {
        it('should have the configured url', () =>
        {
            const url = generalRepository.url;

            expect(url).toBe(VALUES.URL);
        });
    });

    describe('.start()', () =>
    {
        it('should connect to the remote and be available when healthy', async () =>
        {
            const startingRepository = REMOTE_REPOSITORIES.STARTING;

            await startingRepository.start();

            expect(REMOTES.STARTING.connected).toBeTruthy();
            expect(startingRepository.state).toBe(States.AVAILABLE);
        });

        it('should be unavailable when the remote is not healthy', async () =>
        {
            const unhealthyRepository = REMOTE_REPOSITORIES.UNHEALTHY;

            await unhealthyRepository.start();

            expect(unhealthyRepository.state).toBe(States.UNAVAILABLE);
        });

        it('should be stopped and rethrow when connecting to the remote fails', async () =>
        {
            const failingStartRepository = REMOTE_REPOSITORIES.FAILING_START;

            const promise = failingStartRepository.start();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStartRepository.state).toBe(States.STOPPED);
        });
    });

    describe('.stop()', () =>
    {
        it('should disconnect from the remote and be stopped', async () =>
        {
            const stoppingRepository = REMOTE_REPOSITORIES.STOPPING;

            await stoppingRepository.stop();

            expect(REMOTES.STOPPING.connected).toBeFalsy();
            expect(stoppingRepository.state).toBe(States.STOPPED);
        });

        it('should be stopped and rethrow when disconnecting from the remote fails', async () =>
        {
            const failingStopRepository = REMOTE_REPOSITORIES.FAILING_STOP;

            const promise = failingStopRepository.stop();

            await expect(promise).rejects.toEqual(new ServerError());
            expect(failingStopRepository.state).toBe(States.STOPPED);
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should get the health status of the remote', async () =>
        {
            const healthy = await REMOTE_REPOSITORIES.UNHEALTHY.isHealthy();

            expect(healthy).toBeFalsy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get the health of the remote', async () =>
        {
            const health = await generalRepository.getHealth();

            expect(health).toEqual(new Map([[VALUES.HEALTH_CHECK_NAME, true]]));
        });
    });

    describe('.provide(filename)', () =>
    {
        it('should provide a file from the remote', async () =>
        {
            const promise = generalRepository.provide(FILENAMES.REMOTE);

            await expect(promise).resolves.toBe(FILES.REMOTE);
        });

        it('should not provide a file the remote does not have', async () =>
        {
            const promise = generalRepository.provide(FILENAMES.TXT);

            await expect(promise).rejects.toEqual(new FileNotFound(FILENAMES.TXT));
        });
    });
});
