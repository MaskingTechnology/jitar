
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ModuleNotLoaded } from '@jitar/sourcing';

import States from '../src/definitions/States';
import InvalidHealthCheck from '../src/errors/InvalidHealthCheck';
import InvalidHealthCheckModule from '../src/errors/InvalidHealthCheckModule';
import StartingHealthManagerFailed from '../src/errors/StartingHealthManagerFailed';
import StoppingHealthManagerFailed from '../src/errors/StoppingHealthManagerFailed';

import { FILENAMES, HEALTH_CHECKS, HEALTH_MANAGERS, HEALTH_RESULTS, VALUES } from './fixtures';

beforeEach(() =>
{
    vi.useFakeTimers();
});

afterEach(() =>
{
    vi.useRealTimers();
});

describe('HealthManager', () =>
{
    describe('.state', () =>
    {
        it('should be stopped when created', () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const state = emptyManager.state;

            expect(state).toBe(States.STOPPED);
        });

        it('should be starting while loading the health check files', async () =>
        {
            const configuredManager = HEALTH_MANAGERS.CONFIGURED();
            const promise = configuredManager.start();

            const state = configuredManager.state;
            await promise;

            expect(state).toBe(States.STARTING);
        });

        it('should be started when started', async () =>
        {
            const configuredManager = HEALTH_MANAGERS.CONFIGURED();
            await configuredManager.start();

            const state = configuredManager.state;

            expect(state).toBe(States.STARTED);
        });

        it('should be stopped when stopped', async () =>
        {
            const configuredManager = HEALTH_MANAGERS.CONFIGURED();
            await configuredManager.start();
            await configuredManager.stop();

            const state = configuredManager.state;

            expect(state).toBe(States.STOPPED);
        });
    });

    describe('.start()', () =>
    {
        it('should load the configured health check files', async () =>
        {
            const configuredManager = HEALTH_MANAGERS.CONFIGURED();

            await configuredManager.start();

            const health = await configuredManager.getHealth();
            expect(health).toEqual(HEALTH_RESULTS.CONFIGURED);
        });

        it('should do nothing when the manager is started', async () =>
        {
            const configuredManager = HEALTH_MANAGERS.CONFIGURED();
            await configuredManager.start();
            configuredManager.clearHealthChecks();

            await configuredManager.start();

            const health = await configuredManager.getHealth();
            expect(configuredManager.state).toBe(States.STARTED);
            expect(health).toEqual(HEALTH_RESULTS.EMPTY);
        });

        it('should wait for the running start when the manager is starting', async () =>
        {
            const configuredManager = HEALTH_MANAGERS.CONFIGURED();
            const first = configuredManager.start();

            await configuredManager.start();

            const health = await configuredManager.getHealth();
            expect(configuredManager.state).toBe(States.STARTED);
            expect(health).toEqual(HEALTH_RESULTS.CONFIGURED);
            await first;
        });

        it('should throw when the running start fails while the manager is starting', async () =>
        {
            const invalidFileManager = HEALTH_MANAGERS.INVALID_FILE();
            const first = invalidFileManager.start();

            const second = invalidFileManager.start();

            await expect(second).rejects.toEqual(new StartingHealthManagerFailed(new InvalidHealthCheckModule(FILENAMES.INVALID)));
            await expect(first).rejects.toEqual(new StartingHealthManagerFailed(new InvalidHealthCheckModule(FILENAMES.INVALID)));
            expect(invalidFileManager.state).toBe(States.STOPPED);
        });

        it('should throw and stay stopped when a health check file cannot be loaded', async () =>
        {
            const missingFileManager = HEALTH_MANAGERS.MISSING_FILE();

            const promise = missingFileManager.start();

            await expect(promise).rejects.toEqual(new StartingHealthManagerFailed(new ModuleNotLoaded(FILENAMES.MISSING, undefined)));
            expect(missingFileManager.state).toBe(States.STOPPED);
        });

        it('should throw and stay stopped when a health check file has an invalid health check', async () =>
        {
            const invalidFileManager = HEALTH_MANAGERS.INVALID_FILE();

            const promise = invalidFileManager.start();

            await expect(promise).rejects.toEqual(new StartingHealthManagerFailed(new InvalidHealthCheckModule(FILENAMES.INVALID)));
            expect(invalidFileManager.state).toBe(States.STOPPED);
        });

        it('should throw and stay stopped when a health check file has no default export', async () =>
        {
            const noDefaultFileManager = HEALTH_MANAGERS.NO_DEFAULT_FILE();

            const promise = noDefaultFileManager.start();

            await expect(promise).rejects.toEqual(new StartingHealthManagerFailed(new InvalidHealthCheckModule(FILENAMES.NO_DEFAULT)));
            expect(noDefaultFileManager.state).toBe(States.STOPPED);
        });

        it('should keep the health checks unchanged when a later health check file has an invalid health check', async () =>
        {
            const partiallyInvalidFileManager = HEALTH_MANAGERS.PARTIALLY_INVALID_FILE();

            const promise = partiallyInvalidFileManager.start();

            await expect(promise).rejects.toEqual(new StartingHealthManagerFailed(new InvalidHealthCheckModule(FILENAMES.INVALID)));
            const health = await partiallyInvalidFileManager.getHealth();
            expect(partiallyInvalidFileManager.state).toBe(States.STOPPED);
            expect(health).toEqual(HEALTH_RESULTS.BAD); // Only the check added before starting, not the one from the valid file
        });
    });

    describe('.stop()', () =>
    {
        it('should do nothing when the manager is not started', async () =>
        {
            const goodManager = HEALTH_MANAGERS.GOOD();

            await goodManager.stop();

            const health = await goodManager.getHealth();
            expect(goodManager.state).toBe(States.STOPPED);
            expect(health).toEqual(HEALTH_RESULTS.GOOD);
        });

        it('should clear all health checks, including the added ones', async () =>
        {
            const goodManager = HEALTH_MANAGERS.GOOD();
            await goodManager.start();

            await goodManager.stop();

            const health = await goodManager.getHealth();
            expect(health).toEqual(HEALTH_RESULTS.EMPTY);
        });

        it('should throw and stay started when clearing the health checks fails', async () =>
        {
            const failingManager = HEALTH_MANAGERS.FAILING_STOP();
            await failingManager.start();

            const promise = failingManager.stop();

            await expect(promise).rejects.toEqual(new StoppingHealthManagerFailed(VALUES.CLEAR_ERROR));
            expect(failingManager.state).toBe(States.STARTED);
        });
    });

    describe('.loadHealthCheck(filename)', () =>
    {
        it('should add the health check from the default export of the file', async () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            await emptyManager.loadHealthCheck(FILENAMES.GOOD);

            const health = await emptyManager.getHealth();
            expect(health).toEqual(HEALTH_RESULTS.GOOD);
        });

        it('should throw when the file cannot be loaded', async () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const promise = emptyManager.loadHealthCheck(FILENAMES.MISSING);

            await expect(promise).rejects.toEqual(new ModuleNotLoaded(FILENAMES.MISSING, undefined));
        });

        it('should throw when the file has an invalid health check', async () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const promise = emptyManager.loadHealthCheck(FILENAMES.INVALID);

            await expect(promise).rejects.toEqual(new InvalidHealthCheckModule(FILENAMES.INVALID));
        });

        it('should throw when the file has no default export', async () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const promise = emptyManager.loadHealthCheck(FILENAMES.NO_DEFAULT);

            await expect(promise).rejects.toEqual(new InvalidHealthCheckModule(FILENAMES.NO_DEFAULT));
        });
    });

    describe('.addHealthCheck(healthCheck)', () =>
    {
        // Adding valid health checks is already done in the fixture

        it('should replace a health check with the same name', async () =>
        {
            const goodManager = HEALTH_MANAGERS.GOOD();

            goodManager.addHealthCheck(HEALTH_CHECKS.DUPLICATE_NAME);

            const health = await goodManager.getHealth();
            expect(health).toEqual(HEALTH_RESULTS.REPLACED);
        });

        it('should throw when the health check has no isHealthy function', () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const run = () => emptyManager.addHealthCheck(HEALTH_CHECKS.INVALID);

            expect(run).toThrow(new InvalidHealthCheck());
        });

        it('should throw when the isHealthy of the health check is not a function', () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const run = () => emptyManager.addHealthCheck(HEALTH_CHECKS.NON_FUNCTION_IS_HEALTHY);

            expect(run).toThrow(new InvalidHealthCheck());
        });

        it('should throw when the health check has no name', () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const run = () => emptyManager.addHealthCheck(HEALTH_CHECKS.NO_NAME);

            expect(run).toThrow(new InvalidHealthCheck());
        });

        it('should throw when the name of the health check is not a string', () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const run = () => emptyManager.addHealthCheck(HEALTH_CHECKS.NON_STRING_NAME);

            expect(run).toThrow(new InvalidHealthCheck());
        });
    });

    describe('.clearHealthChecks()', () =>
    {
        it('should remove all health checks', async () =>
        {
            const mixedManager = HEALTH_MANAGERS.MIXED();

            mixedManager.clearHealthChecks();

            const health = await mixedManager.getHealth();
            expect(health).toEqual(HEALTH_RESULTS.EMPTY);
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should be healthy without health checks', async () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const isHealthy = await emptyManager.isHealthy();

            expect(isHealthy).toBeTruthy();
        });

        it('should be healthy with a good health check', async () =>
        {
            const goodManager = HEALTH_MANAGERS.GOOD();

            const isHealthy = await goodManager.isHealthy();

            expect(isHealthy).toBeTruthy();
        });

        it('should be unhealthy with a bad health check', async () =>
        {
            const badManager = HEALTH_MANAGERS.BAD();

            const isHealthy = await badManager.isHealthy();

            expect(isHealthy).toBeFalsy();
        });

        it('should be unhealthy when a health check throws an error', async () =>
        {
            const errorManager = HEALTH_MANAGERS.ERROR();

            const isHealthy = await errorManager.isHealthy();

            expect(isHealthy).toBeFalsy();
        });

        it('should be unhealthy with a timed out health check', async () =>
        {
            const timedOutManager = HEALTH_MANAGERS.TIMED_OUT();

            const promise = timedOutManager.isHealthy();
            await vi.advanceTimersByTimeAsync(VALUES.SHORT_DURATION);

            const isHealthy = await promise;
            expect(isHealthy).toBeFalsy();
        });

        it('should be healthy with an in time health check', async () =>
        {
            const inTimeManager = HEALTH_MANAGERS.IN_TIME();

            const promise = inTimeManager.isHealthy();
            await vi.advanceTimersByTimeAsync(VALUES.SHORT_DURATION);

            const isHealthy = await promise;
            expect(isHealthy).toBeTruthy();
        });

        it('should clear the timeout timer when a health check finishes in time', async () =>
        {
            const inTimeManager = HEALTH_MANAGERS.IN_TIME();

            const promise = inTimeManager.isHealthy();
            await vi.advanceTimersByTimeAsync(VALUES.SHORT_DURATION);
            await promise;

            const timerCount = vi.getTimerCount();
            expect(timerCount).toBe(0);
        });
    });

    describe('.getHealth()', () =>
    {
        it('should get an empty result without health checks', async () =>
        {
            const emptyManager = HEALTH_MANAGERS.EMPTY();

            const health = await emptyManager.getHealth();

            expect(health).toEqual(HEALTH_RESULTS.EMPTY);
        });

        it('should get the result of every health check', async () =>
        {
            const mixedManager = HEALTH_MANAGERS.MIXED();

            const promise = mixedManager.getHealth();
            await vi.advanceTimersByTimeAsync(VALUES.SHORT_DURATION);

            const health = await promise;
            expect(health).toEqual(HEALTH_RESULTS.MIXED);
        });
    });
});
