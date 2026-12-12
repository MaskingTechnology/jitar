
import { describe, expect, it } from 'vitest';

import States from '../../src/common/definitions/States';

import { ERRORS, STATE_MANAGERS, TASKS } from './fixtures';

const stoppedManager = STATE_MANAGERS.STOPPED;
const startedManager = STATE_MANAGERS.STARTED;

describe('common/StateManager', () =>
{
    describe('.state', () =>
    {
        it('should be stopped by default', () =>
        {
            const state = stoppedManager.state;

            expect(state).toBe(States.STOPPED);
        });
    });

    describe('.start(task)', () =>
    {
        it('should run the task and be starting', async () =>
        {
            const startingManager = STATE_MANAGERS.STARTING;

            await startingManager.start(TASKS.START.run);

            expect(TASKS.START.called).toBeTruthy();
            expect(startingManager.state).toBe(States.STARTING);
        });

        it('should not run the task when already started', async () =>
        {
            await startedManager.start(TASKS.START_STARTED.run);

            expect(TASKS.START_STARTED.called).toBeFalsy();
            expect(startedManager.state).toBe(States.AVAILABLE);
        });

        it('should be stopped and rethrow when the task fails', async () =>
        {
            const failingManager = STATE_MANAGERS.FAILING_START;

            const promise = failingManager.start(TASKS.FAILING);

            await expect(promise).rejects.toBe(ERRORS.TASK);
            expect(failingManager.state).toBe(States.STOPPED);
        });
    });

    describe('.stop(task)', () =>
    {
        it('should run the task and be stopped', async () =>
        {
            const stoppingManager = STATE_MANAGERS.STOPPING;

            await stoppingManager.stop(TASKS.STOP.run);

            expect(TASKS.STOP.called).toBeTruthy();
            expect(stoppingManager.state).toBe(States.STOPPED);
        });

        it('should not run the task when already stopped', async () =>
        {
            await stoppedManager.stop(TASKS.STOP_STOPPED.run);

            expect(TASKS.STOP_STOPPED.called).toBeFalsy();
        });

        it('should be stopped and rethrow when the task fails, and start again afterwards', async () =>
        {
            const failingManager = STATE_MANAGERS.FAILING_STOP;

            const promise = failingManager.stop(TASKS.FAILING);

            await expect(promise).rejects.toBe(ERRORS.TASK);
            expect(failingManager.state).toBe(States.STOPPED);

            await failingManager.start(TASKS.START_AFTER_FAILED_STOP.run);

            expect(TASKS.START_AFTER_FAILED_STOP.called).toBeTruthy();
        });
    });

    describe('.isStarted()', () =>
    {
        it('should tell it is started when not stopped', () =>
        {
            const isStarted = startedManager.isStarted();

            expect(isStarted).toBeTruthy();
        });

        it('should tell it is not started when stopped', () =>
        {
            const isStarted = stoppedManager.isStarted();

            expect(isStarted).toBeFalsy();
        });
    });

    describe('.isStopped()', () =>
    {
        it('should tell it is stopped when stopped', () =>
        {
            const isStopped = stoppedManager.isStopped();

            expect(isStopped).toBeTruthy();
        });

        it('should tell it is not stopped when started', () =>
        {
            const isStopped = startedManager.isStopped();

            expect(isStopped).toBeFalsy();
        });
    });

    describe('.isAvailable()', () =>
    {
        it('should tell it is available when available', () =>
        {
            const isAvailable = startedManager.isAvailable();

            expect(isAvailable).toBeTruthy();
        });

        it('should tell it is not available when stopped', () =>
        {
            const isAvailable = stoppedManager.isAvailable();

            expect(isAvailable).toBeFalsy();
        });
    });

    describe('.setAvailability(available)', () =>
    {
        const settingManager = STATE_MANAGERS.SETTING;

        it('should set and return the available state when available', () =>
        {
            const state = settingManager.setAvailability(true);

            expect(state).toBe(States.AVAILABLE);
            expect(settingManager.state).toBe(States.AVAILABLE);
        });

        it('should set and return the unavailable state when not available', () =>
        {
            const state = settingManager.setAvailability(false);

            expect(state).toBe(States.UNAVAILABLE);
            expect(settingManager.state).toBe(States.UNAVAILABLE);
        });
    });

    describe('.setUnavailable()', () =>
    {
        it('should set the unavailable state', () =>
        {
            const unsettingManager = STATE_MANAGERS.UNSETTING;

            unsettingManager.setUnavailable();

            expect(unsettingManager.state).toBe(States.UNAVAILABLE);
        });
    });

    // The other setters only assign a state, which is covered by the tests above
});
