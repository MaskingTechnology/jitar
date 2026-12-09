
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import States from '../src/definitions/States';
import InvalidInterval from '../src/errors/InvalidInterval';
import InvalidStopTimeout from '../src/errors/InvalidStopTimeout';
import ScheduleManager from '../src/ScheduleManager';

import { logger, SCHEDULE_MANAGERS, TASKS, VALUES, writer } from './fixtures';

beforeEach(() =>
{
    vi.useFakeTimers();

    Object.values(TASKS).forEach(task => task.clear());

    writer.clear();
});

afterEach(() =>
{
    vi.useRealTimers();
});

describe('ScheduleManager', () =>
{
    describe('constructor', () =>
    {
        it('should not accept a stop timeout below 1', () =>
        {
            const create = () => new ScheduleManager(logger, VALUES.BELOW_MINIMUM_TIMEOUT);

            expect(create).toThrow(new InvalidStopTimeout(VALUES.BELOW_MINIMUM_TIMEOUT));
        });

        it('should not accept a stop timeout above the largest timeout', () =>
        {
            const create = () => new ScheduleManager(logger, VALUES.ABOVE_MAXIMUM_TIMEOUT);

            expect(create).toThrow(new InvalidStopTimeout(VALUES.ABOVE_MAXIMUM_TIMEOUT));
        });

        it('should not accept a stop timeout that is not a whole number', () =>
        {
            const create = () => new ScheduleManager(logger, VALUES.FRACTION_TIMEOUT);

            expect(create).toThrow(new InvalidStopTimeout(VALUES.FRACTION_TIMEOUT));
        });
    });

    describe('.state', () =>
    {
        it('should be created when not started', () =>
        {
            const createdManager = SCHEDULE_MANAGERS.CREATED();

            const state = createdManager.state;

            expect(state).toBe(States.CREATED);
        });

        it('should be started when started', () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            const state = startedManager.state;

            expect(state).toBe(States.STARTED);
        });

        it('should be stopping while waiting for running executions', async () =>
        {
            const slowManager = SCHEDULE_MANAGERS.SLOW();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);
            const promise = slowManager.stop();

            const state = slowManager.state;
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION);
            await promise;

            expect(state).toBe(States.STOPPING);
        });

        it('should be stopped when stopped', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();
            await startedManager.stop();

            const state = startedManager.state;

            expect(state).toBe(States.STOPPED);
        });
    });

    describe('.start()', () =>
    {
        it('should start all created tasks', async () =>
        {
            const createdManager = SCHEDULE_MANAGERS.CREATED();

            createdManager.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(1);
            expect(TASKS.SECOND.executions).toBe(1);
        });

        it('should not start again after it has stopped', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();
            await startedManager.stop();

            startedManager.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(startedManager.state).toBe(States.STOPPED);
            expect(TASKS.FIRST.executions).toBe(0);
        });
    });

    describe('.stop()', () =>
    {
        it('should do nothing when the manager is not started', async () =>
        {
            const createdManager = SCHEDULE_MANAGERS.CREATED();

            await createdManager.stop();

            expect(createdManager.state).toBe(States.CREATED);
        });

        it('should stop all tasks', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            await startedManager.stop();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.FIRST.executions).toBe(1);
            expect(TASKS.SECOND.executions).toBe(1);
        });

        it('should wait for running executions to finish', async () =>
        {
            const slowManager = SCHEDULE_MANAGERS.SLOW();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const promise = slowManager.stop();
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION);
            await promise;

            expect(slowManager.state).toBe(States.STOPPED);
            expect(writer.messages).toHaveLength(0);
        });

        it('should log a warning when a task does not stop within the limit', async () =>
        {
            const limitedManager = SCHEDULE_MANAGERS.LIMITED();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const promise = limitedManager.stop();
            await vi.advanceTimersByTimeAsync(VALUES.STOP_TIMEOUT);
            await promise;

            expect(limitedManager.state).toBe(States.STOPPED);
            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.SLOW_NAME}' did not stop within ${VALUES.STOP_TIMEOUT}ms`);
        });
    });

    describe('.createTask(name, task, interval)', () =>
    {
        it('should start the task immediately when the manager is started', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            startedManager.createTask(VALUES.NEW_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.NEW.executions).toBe(1);
        });

        it('should use the default interval when no interval is given', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            startedManager.createTask(VALUES.NEW_NAME, TASKS.DEFAULT.execute);
            await vi.advanceTimersByTimeAsync(VALUES.DEFAULT_INTERVAL - 1);
            const executionsBefore = TASKS.DEFAULT.executions;

            await vi.advanceTimersByTimeAsync(1);
            const executionsAfter = TASKS.DEFAULT.executions;

            expect(executionsBefore).toBe(0);
            expect(executionsAfter).toBe(1);
        });

        it('should not start the task when the manager is not started', async () =>
        {
            const createdManager = SCHEDULE_MANAGERS.CREATED();

            createdManager.createTask(VALUES.NEW_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.NEW.executions).toBe(0);
        });

        it('should not start the task when the manager is stopped', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();
            await startedManager.stop();

            startedManager.createTask(VALUES.NEW_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.NEW.executions).toBe(0);
        });

        it('should keep the existing task and log a warning when the name already exists', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            startedManager.createTask(VALUES.FIRST_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(1);
            expect(TASKS.NEW.executions).toBe(0);
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.FIRST_NAME}' already exists`);
        });

        it('should not register the task when its interval is invalid', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            const create = () => startedManager.createTask(VALUES.NEW_NAME, TASKS.NEW.execute, VALUES.BELOW_MINIMUM_TIMEOUT);
            expect(create).toThrow(new InvalidInterval(VALUES.NEW_NAME, VALUES.BELOW_MINIMUM_TIMEOUT));

            startedManager.createTask(VALUES.NEW_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.NEW.executions).toBe(1);
        });
    });

    describe('.removeTask(name)', () =>
    {
        it('should stop and remove the task', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.removeTask(VALUES.FIRST_NAME);
            startedManager.createTask(VALUES.FIRST_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(0);
            expect(TASKS.NEW.executions).toBe(1);
            expect(TASKS.SECOND.executions).toBe(1);
        });

        it('should wait for a running execution to finish', async () =>
        {
            const slowManager = SCHEDULE_MANAGERS.SLOW();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            let removed = false;
            const promise = slowManager.removeTask(VALUES.SLOW_NAME).then(() => { removed = true; });
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION - 1);
            const removedDuring = removed;

            await vi.advanceTimersByTimeAsync(1);
            await promise;

            expect(removedDuring).toBe(false);
            expect(removed).toBe(true);
            expect(writer.messages).toHaveLength(0);
        });

        it('should log a warning when the task does not stop within the limit', async () =>
        {
            const limitedManager = SCHEDULE_MANAGERS.LIMITED();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const promise = limitedManager.removeTask(VALUES.SLOW_NAME);
            await vi.advanceTimersByTimeAsync(VALUES.STOP_TIMEOUT);
            await promise;

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.SLOW_NAME}' did not stop within ${VALUES.STOP_TIMEOUT}ms`);
        });

        it('should log a warning when the task is unknown', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.removeTask(VALUES.UNKNOWN_NAME);

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.UNKNOWN_NAME}' not found`);
        });
    });
});
