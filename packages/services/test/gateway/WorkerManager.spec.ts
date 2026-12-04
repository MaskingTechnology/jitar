
import { describe, expect, it } from 'vitest';

import { ProcedureNotFound, Response, StatusCodes } from '@jitar/execution';

import States from '../../src/common/definitions/States';
import UnknownWorker from '../../src/gateway/errors/UnknownWorker';

import { REMOTE_WORKERS, REMOTES, REQUESTS, SCHEDULE_MANAGERS, VALUES, WORKER_MANAGERS } from './fixtures';

const filledManager = WORKER_MANAGERS.FILLED;

describe('gateway/WorkerManager', () =>
{
    describe('.workers', () =>
    {
        it('should get all workers', () =>
        {
            const workers = filledManager.workers;

            expect(workers).toEqual([REMOTE_WORKERS.MANAGED_FIRST, REMOTE_WORKERS.MANAGED_SECOND]);
        });
    });

    describe('.balancers', () =>
    {
        it('should not let changes to the returned map change its balancers', () =>
        {
            const exposingManager = WORKER_MANAGERS.EXPOSING;

            exposingManager.balancers.delete('first');

            expect(exposingManager.balancers.has('first')).toBeTruthy();
        });
    });

    describe('.start()', () =>
    {
        it('should start monitoring the workers', () =>
        {
            WORKER_MANAGERS.STARTING.start();

            expect(SCHEDULE_MANAGERS.STARTING.lastTask.started).toBeTruthy();
        });
    });

    describe('.stop()', () =>
    {
        it('should stop monitoring the workers', () =>
        {
            WORKER_MANAGERS.STOPPING.stop();

            expect(SCHEDULE_MANAGERS.STOPPING.lastTask.started).toBeFalsy();
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should get the unique procedure names', () =>
        {
            const procedureNames = filledManager.getProcedureNames();

            expect(procedureNames).toEqual(['first', 'second']);
        });
    });

    describe('.hasProcedure(fqn)', () =>
    {
        it('should confirm containing existing procedure names', () =>
        {
            const hasFirst = filledManager.hasProcedure('first');
            const hasSecond = filledManager.hasProcedure('second');

            expect(hasFirst).toBeTruthy();
            expect(hasSecond).toBeTruthy();
        });

        it('should deny containing non-existing procedure names', () =>
        {
            const hasThird = filledManager.hasProcedure('third');

            expect(hasThird).toBeFalsy();
        });
    });

    describe('.addWorker(worker)', () =>
    {
        // The workers are already added in the fixtures

        it('should assign an id to added workers', () =>
        {
            const id = REMOTE_WORKERS.MANAGED_FIRST.id;

            expect(id).toBeDefined();
            expect(id).not.toBe(REMOTE_WORKERS.MANAGED_SECOND.id);
        });

        it('should create balancers for the procedures of added workers', () =>
        {
            const balancers = filledManager.balancers;

            expect(balancers.size).toBe(2);
            expect(balancers.get('first')?.workers).toEqual([REMOTE_WORKERS.MANAGED_FIRST, REMOTE_WORKERS.MANAGED_SECOND]);
            expect(balancers.get('second')?.workers).toEqual([REMOTE_WORKERS.MANAGED_SECOND]);
        });

        it('should keep the id and a single entry when a worker is added again', () =>
        {
            const readdingManager = WORKER_MANAGERS.READDING;
            const readdedWorker = REMOTE_WORKERS.READDED;
            const firstId = readdedWorker.id;

            const id = readdingManager.addWorker(readdedWorker);

            expect(id).toBe(firstId);
            expect(readdingManager.workers).toEqual([readdedWorker]);
            expect(readdingManager.balancers.get('first')?.workers).toEqual([readdedWorker]);
        });
    });

    describe('.getWorker(id)', () =>
    {
        it('should get a known worker by id', () =>
        {
            const worker = filledManager.getWorker(REMOTE_WORKERS.MANAGED_FIRST.id as string);

            expect(worker).toBe(REMOTE_WORKERS.MANAGED_FIRST);
        });

        it('should throw an error when worker id is unknown', () =>
        {
            const run = () => filledManager.getWorker(VALUES.UNKNOWN_WORKER_ID);

            expect(run).toThrow(new UnknownWorker(VALUES.UNKNOWN_WORKER_ID));
        });
    });

    describe('.reportWorker(id, state)', () =>
    {
        const reportingManager = WORKER_MANAGERS.REPORTING;

        it('should report the state to a known worker', () =>
        {
            const reportedWorker = REMOTE_WORKERS.REPORTED;

            reportingManager.reportWorker(reportedWorker.id as string, States.UNAVAILABLE);

            expect(reportedWorker.state).toBe(States.UNAVAILABLE);
        });

        it('should throw an error when worker id is unknown', () =>
        {
            const run = () => reportingManager.reportWorker(VALUES.UNKNOWN_WORKER_ID, States.AVAILABLE);

            expect(run).toThrow(new UnknownWorker(VALUES.UNKNOWN_WORKER_ID));
        });
    });

    describe('.removeWorker(id)', () =>
    {
        const removingManager = WORKER_MANAGERS.REMOVING;

        it('should remove a known worker, its balancing and the procedures no worker has any more', async () =>
        {
            const removedWorker = REMOTE_WORKERS.REMOVED;

            const worker = removingManager.removeWorker(removedWorker.id as string);
            const promise = removingManager.run(REQUESTS.SECOND);

            expect(worker).toBe(removedWorker);
            expect(removingManager.workers).toEqual([REMOTE_WORKERS.KEPT]);
            expect(removingManager.balancers.get('first')?.workers).toEqual([REMOTE_WORKERS.KEPT]);
            expect(removingManager.balancers.has('second')).toBeFalsy();
            await expect(promise).rejects.toEqual(new ProcedureNotFound('second'));
        });

        it('should remove a worker with a procedure it has no balancer for', () =>
        {
            const growingManager = WORKER_MANAGERS.GROWING;
            const grownWorker = REMOTE_WORKERS.GROWN;

            const worker = growingManager.removeWorker(grownWorker.id as string);

            expect(worker).toBe(grownWorker);
            expect(growingManager.workers).toEqual([]);
            expect(growingManager.balancers.size).toBe(0);
        });

        it('should throw an error when worker id is unknown', () =>
        {
            const run = () => removingManager.removeWorker(VALUES.UNKNOWN_WORKER_ID);

            expect(run).toThrow(new UnknownWorker(VALUES.UNKNOWN_WORKER_ID));
        });
    });

    describe('.run(request)', () =>
    {
        it('should run an existing procedure', async () =>
        {
            const promise = filledManager.run(REQUESTS.FIRST);

            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, VALUES.REMOTE_RESULT));
        });

        it('should not run a non-existing procedure', async () =>
        {
            const promise = filledManager.run(REQUESTS.NON_EXISTING);

            await expect(promise).rejects.toEqual(new ProcedureNotFound('nonExisting'));
        });
    });

    describe('monitoring', () =>
    {
        it('should remove and stop the stopped workers and keep the others', async () =>
        {
            const monitoringManager = WORKER_MANAGERS.MONITORING;

            await SCHEDULE_MANAGERS.MONITORING.lastTask.execute();

            expect(monitoringManager.workers).toEqual([REMOTE_WORKERS.ACTIVE]);
            expect(REMOTE_WORKERS.ACTIVE.state).toBe(States.AVAILABLE);
            expect(REMOTES.EXPIRED_WORKER.connected).toBeFalsy();
        });
    });
});
