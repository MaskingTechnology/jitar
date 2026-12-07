
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ScheduledTask from '../src/ScheduledTask';

import { REMOVABLE_SCHEDULED_TASK, SCHEDULE_MANAGERS, SCHEDULED_TASKS, TASKS, VALUES } from './fixtures';

const generalScheduleManager = SCHEDULE_MANAGERS.GENERAL;

beforeEach(() =>
{
    vi.useFakeTimers();

    Object.values(TASKS).forEach(task => task.clear());
});

afterEach(() =>
{
    Object.values(SCHEDULE_MANAGERS).forEach(scheduleManager => scheduleManager.stopAll());

    vi.useRealTimers();
});

describe('ScheduleManager', () =>
{
    describe('.create(task, interval)', () =>
    {
        // Registering the created tasks is verified by the .startAll() and .stopAll() tests

        const emptyScheduleManager = SCHEDULE_MANAGERS.EMPTY;

        it('should create a scheduled task', () =>
        {
            const scheduledTask = emptyScheduleManager.create(TASKS.CUSTOM.execute, VALUES.CUSTOM_INTERVAL);

            expect(scheduledTask).toBeInstanceOf(ScheduledTask);
        });
    });

    describe('.remove(scheduledTask)', () =>
    {
        const removeScheduleManager = SCHEDULE_MANAGERS.REMOVE;

        it('should not start a removed task', async () =>
        {
            removeScheduleManager.remove(REMOVABLE_SCHEDULED_TASK);

            removeScheduleManager.startAll();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.REMOVABLE.executions).toBe(0);
            expect(TASKS.KEPT.executions).toBe(1);
        });

        it('should ignore a task that is not registered', async () =>
        {
            const singleScheduleManager = SCHEDULE_MANAGERS.SINGLE;

            singleScheduleManager.remove(SCHEDULED_TASKS.UNKNOWN);

            singleScheduleManager.startAll();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.SINGLE.executions).toBe(1);
        });
    });

    describe('.startAll()', () =>
    {
        it('should start all tasks', async () =>
        {
            generalScheduleManager.startAll();

            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            expect(TASKS.FIRST.executions).toBe(1);
            expect(TASKS.SECOND.executions).toBe(1);
        });
    });

    describe('.stopAll()', () =>
    {
        it('should stop all tasks', async () =>
        {
            generalScheduleManager.startAll();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL);

            generalScheduleManager.stopAll();
            await vi.advanceTimersByTimeAsync(VALUES.CUSTOM_INTERVAL * 2);

            expect(TASKS.FIRST.executions).toBe(1);
            expect(TASKS.SECOND.executions).toBe(1);
        });
    });
});
