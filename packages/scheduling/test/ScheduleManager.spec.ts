
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import States from '../src/definitions/States';

import { SCHEDULE_MANAGERS, TASKS, VALUES, writer } from './fixtures';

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
            slowManager.stop();

            const state = slowManager.state;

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

        it('should not start the task when the manager is not started', async () =>
        {
            const createdManager = SCHEDULE_MANAGERS.CREATED();

            createdManager.createTask(VALUES.NEW_NAME, TASKS.NEW.execute, VALUES.CUSTOM_INTERVAL);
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
    });

    describe('.removeTask(name)', () =>
    {
        it('should stop and remove the task', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.removeTask(VALUES.FIRST_NAME);
            startedManager.startAllTasks();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(0);
            expect(TASKS.SECOND.executions).toBe(1);
        });

        it('should log a warning when the task is unknown', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.removeTask(VALUES.UNKNOWN_NAME);

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.UNKNOWN_NAME}' not found`);
        });
    });

    describe('.startTask(name)', () =>
    {
        it('should start a stopped task', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();
            await startedManager.stopTask(VALUES.FIRST_NAME);

            startedManager.startTask(VALUES.FIRST_NAME);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(1);
        });

        it('should not start the task while the manager is stopping', async () =>
        {
            const slowManager = SCHEDULE_MANAGERS.SLOW();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);
            const promise = slowManager.stop();

            slowManager.startTask(VALUES.SLOW_NAME);
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION + VALUES.CUSTOM_INTERVAL);
            await promise;

            expect(TASKS.SLOW.executions).toBe(1);
        });

        it('should log a warning when the task is unknown', () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            startedManager.startTask(VALUES.UNKNOWN_NAME);

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.UNKNOWN_NAME}' not found`);
        });
    });

    describe('.stopTask(name)', () =>
    {
        it('should only stop the task', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.stopTask(VALUES.FIRST_NAME);
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(0);
            expect(TASKS.SECOND.executions).toBe(1);
        });

        it('should log a warning when the task is unknown', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.stopTask(VALUES.UNKNOWN_NAME);

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task '${VALUES.UNKNOWN_NAME}' not found`);
        });
    });

    describe('.startAllTasks()', () =>
    {
        it('should start all stopped tasks', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();
            await startedManager.stopAllTasks();

            startedManager.startAllTasks();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(1);
            expect(TASKS.SECOND.executions).toBe(1);
        });

        it('should not start the tasks when the manager is not started', async () =>
        {
            const createdManager = SCHEDULE_MANAGERS.CREATED();

            createdManager.startAllTasks();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(0);
            expect(TASKS.SECOND.executions).toBe(0);
        });
    });

    describe('.stopAllTasks()', () =>
    {
        it('should stop all tasks and keep the manager started', async () =>
        {
            const startedManager = SCHEDULE_MANAGERS.STARTED();

            await startedManager.stopAllTasks();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(startedManager.state).toBe(States.STARTED);
            expect(TASKS.FIRST.executions).toBe(0);
            expect(TASKS.SECOND.executions).toBe(0);
        });
    });
});
