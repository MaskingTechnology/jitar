
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import TaskStates from '../src/definitions/TaskStates';
import InvalidInterval from '../src/errors/InvalidInterval';
import ScheduledTask from '../src/ScheduledTask';

import { logger, SCHEDULED_TASKS, TASKS, VALUES, writer } from './fixtures';

beforeEach(() =>
{
    vi.useFakeTimers();

    Object.values(TASKS).forEach(task => task.clear());

    writer.clear();
});

afterEach(() =>
{
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

describe('ScheduledTask', () =>
{
    describe('constructor', () =>
    {
        it('should not accept an interval below 1', () =>
        {
            const create = () => new ScheduledTask(logger, VALUES.NEW_NAME, TASKS.DEFAULT.execute, VALUES.BELOW_MINIMUM_TIMEOUT);

            expect(create).toThrow(new InvalidInterval(VALUES.NEW_NAME, VALUES.BELOW_MINIMUM_TIMEOUT));
        });

        it('should not accept an interval above the largest timeout', () =>
        {
            const create = () => new ScheduledTask(logger, VALUES.NEW_NAME, TASKS.DEFAULT.execute, VALUES.ABOVE_MAXIMUM_TIMEOUT);

            expect(create).toThrow(new InvalidInterval(VALUES.NEW_NAME, VALUES.ABOVE_MAXIMUM_TIMEOUT));
        });

        it('should not accept an interval that is not a whole number', () =>
        {
            const create = () => new ScheduledTask(logger, VALUES.NEW_NAME, TASKS.DEFAULT.execute, VALUES.FRACTION_TIMEOUT);

            expect(create).toThrow(new InvalidInterval(VALUES.NEW_NAME, VALUES.FRACTION_TIMEOUT));
        });
    });

    describe('.state', () =>
    {
        it('should be stopped when not started', () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();

            const state = customScheduledTask.state;

            expect(state).toBe(TaskStates.STOPPED);
        });

        it('should be scheduled when started', () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();
            customScheduledTask.start();

            const state = customScheduledTask.state;

            expect(state).toBe(TaskStates.SCHEDULED);
        });

        it('should be executing during its execution', async () =>
        {
            const slowScheduledTask = SCHEDULED_TASKS.SLOW();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const state = slowScheduledTask.state;

            expect(state).toBe(TaskStates.EXECUTING);
        });

        it('should be scheduled again after its execution', async () =>
        {
            const slowScheduledTask = SCHEDULED_TASKS.SLOW();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL + VALUES.TASK_DURATION);

            const state = slowScheduledTask.state;

            expect(state).toBe(TaskStates.SCHEDULED);
        });

        it('should be stopping when stopped during its execution', async () =>
        {
            const slowScheduledTask = SCHEDULED_TASKS.SLOW();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);
            const promise = slowScheduledTask.stop();

            const state = slowScheduledTask.state;
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION);
            await promise;

            expect(state).toBe(TaskStates.STOPPING);
        });

        it('should be stopped when stopped', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();
            customScheduledTask.start();
            await customScheduledTask.stop();

            const state = customScheduledTask.state;

            expect(state).toBe(TaskStates.STOPPED);
        });
    });

    describe('.start()', () =>
    {
        it('should not execute the task before the interval has passed', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();

            customScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL - 1);

            expect(TASKS.CUSTOM.executions).toBe(0);
        });

        it('should execute the task at every interval', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();

            customScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 3);

            expect(TASKS.CUSTOM.executions).toBe(3);
        });

        it('should not schedule the task twice when it is already started', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();

            customScheduledTask.start();
            customScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.CUSTOM.executions).toBe(1);
        });

        it('should use the default interval when no interval is given', async () =>
        {
            const defaultScheduledTask = SCHEDULED_TASKS.DEFAULT();

            defaultScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.DEFAULT_INTERVAL - 1);
            const executionsBefore = TASKS.DEFAULT.executions;

            await vi.advanceTimersByTimeAsync(1);
            const executionsAfter = TASKS.DEFAULT.executions;

            expect(executionsBefore).toBe(0);
            expect(executionsAfter).toBe(1);
        });

        it('should log a warning with its name when the task fails', async () =>
        {
            const failingScheduledTask = SCHEDULED_TASKS.FAILING();

            failingScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task 'failing' failed Error: ${VALUES.FAILURE_MESSAGE}`);
        });

        it('should keep executing the task after it has failed', async () =>
        {
            const failingScheduledTask = SCHEDULED_TASKS.FAILING();

            failingScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.FAILING.executions).toBe(2);
            expect(writer.messages).toHaveLength(2);
        });

        it('should execute the task when timeouts are numbers, like in browsers', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();
            const nodeSetTimeout = globalThis.setTimeout;
            vi.stubGlobal('setTimeout', (handler: () => void, delay: number) => Number(nodeSetTimeout(handler, delay)));

            customScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.CUSTOM.executions).toBe(1);
        });

        it('should not overlap executions when restarted during an execution that outlasts the interval', async () =>
        {
            const longScheduledTask = SCHEDULED_TASKS.LONG();
            longScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);
            const promise = longScheduledTask.stop();

            longScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.LONG_TASK_DURATION - 1);
            const executionsDuring = TASKS.LONG.executions;

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL + 1);
            const executionsAfter = TASKS.LONG.executions;
            await promise;

            expect(executionsDuring).toBe(1);
            expect(executionsAfter).toBe(2);
        });
    });

    describe('.stop()', () =>
    {
        it('should stop executing the task', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();
            customScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            await customScheduledTask.stop();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.CUSTOM.executions).toBe(1);
        });

        it('should wait for a running execution to finish', async () =>
        {
            const slowScheduledTask = SCHEDULED_TASKS.SLOW();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const promise = slowScheduledTask.stop();
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION);
            await promise;

            expect(slowScheduledTask.state).toBe(TaskStates.STOPPED);
        });

        it('should stop executing the task when stopped during its execution', async () =>
        {
            const slowScheduledTask = SCHEDULED_TASKS.SLOW();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const promise = slowScheduledTask.stop();
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION + VALUES.CUSTOM_INTERVAL * 2);
            await promise;

            expect(TASKS.SLOW.executions).toBe(1);
        });

        it('should execute the task once per interval when restarted during its execution', async () =>
        {
            const slowScheduledTask = SCHEDULED_TASKS.SLOW();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            const promise = slowScheduledTask.stop();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);
            await promise;

            expect(TASKS.SLOW.executions).toBe(2);
        });

        it('should do nothing when the task is not started', async () =>
        {
            const customScheduledTask = SCHEDULED_TASKS.CUSTOM();

            await customScheduledTask.stop();

            expect(customScheduledTask.state).toBe(TaskStates.STOPPED);
        });
    });
});
