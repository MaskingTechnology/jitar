
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SCHEDULED_TASKS, TASKS, VALUES, writer } from './fixtures';

const defaultScheduledTask = SCHEDULED_TASKS.DEFAULT;
const customScheduledTask = SCHEDULED_TASKS.CUSTOM;
const failingScheduledTask = SCHEDULED_TASKS.FAILING;
const slowScheduledTask = SCHEDULED_TASKS.SLOW;

beforeEach(() =>
{
    vi.useFakeTimers();

    Object.values(TASKS).forEach(task => task.clear());

    writer.clear();
});

afterEach(() =>
{
    Object.values(SCHEDULED_TASKS).forEach(scheduledTask => scheduledTask.stop());

    vi.useRealTimers();
});

describe('ScheduledTask', () =>
{
    describe('.start()', () =>
    {
        it('should not execute the task before the interval has passed', async () =>
        {
            customScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL - 1);

            expect(TASKS.CUSTOM.executions).toBe(0);
        });

        it('should execute the task when the interval has passed', async () =>
        {
            customScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.CUSTOM.executions).toBe(1);
        });

        it('should execute the task at every interval', async () =>
        {
            customScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 3);

            expect(TASKS.CUSTOM.executions).toBe(3);
        });

        it('should not schedule the task twice when it is already started', async () =>
        {
            customScheduledTask.start();
            customScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.CUSTOM.executions).toBe(1);
        });

        it('should use the default interval when no interval is given', async () =>
        {
            defaultScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.DEFAULT_INTERVAL - 1);
            const executionsBefore = TASKS.DEFAULT.executions;

            await vi.advanceTimersByTimeAsync(1);
            const executionsAfter = TASKS.DEFAULT.executions;

            expect(executionsBefore).toBe(0);
            expect(executionsAfter).toBe(1);
        });

        it('should log a warning when the task fails', async () =>
        {
            failingScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(writer.lastMethod).toBe('warn');
            expect(writer.lastMessage).toMatch(`Scheduled task failed Error: ${VALUES.FAILURE_MESSAGE}`);
        });

        it('should keep executing the task after it has failed', async () =>
        {
            failingScheduledTask.start();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.FAILING.executions).toBe(2);
            expect(writer.messages).toHaveLength(2);
        });
    });

    describe('.stop()', () =>
    {
        it('should stop executing the task', async () =>
        {
            customScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            customScheduledTask.stop();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.CUSTOM.executions).toBe(1);
        });

        it('should stop executing the task when stopped during its execution', async () =>
        {
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            slowScheduledTask.stop();
            await vi.advanceTimersByTimeAsync(VALUES.TASK_DURATION + VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.SLOW.executions).toBe(1);
        });

        it('should execute the task once per interval when restarted during its execution', async () =>
        {
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            slowScheduledTask.stop();
            slowScheduledTask.start();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.SLOW.executions).toBe(2);
        });

        it('should not throw when the task is not started', () =>
        {
            const run = () => customScheduledTask.stop();

            expect(run).not.toThrow();
        });
    });
});
