
import { describe, expect, it } from 'vitest';

import { Response, StatusCodes } from '@jitar/execution';

import NoWorkerAvailable from '../../src/gateway/errors/NoWorkerAvailable';

import { REMOTE_WORKERS, REQUESTS, VALUES, WORKER_BALANCERS } from './fixtures';

const emptyBalancer = WORKER_BALANCERS.EMPTY;

describe('gateway/WorkerBalancer', () =>
{
    describe('.workers', () =>
    {
        it('should not let changes to the returned list change its workers', () =>
        {
            const exposingBalancer = WORKER_BALANCERS.EXPOSING;

            exposingBalancer.workers.push(REMOTE_WORKERS.AVAILABLE_SECOND);

            expect(exposingBalancer.workers).toEqual([REMOTE_WORKERS.AVAILABLE_FIRST]);
        });
    });

    describe('.addWorker(worker)', () =>
    {
        it('should add a worker only once', () =>
        {
            const addingBalancer = WORKER_BALANCERS.ADDING;

            addingBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);
            addingBalancer.addWorker(REMOTE_WORKERS.AVAILABLE_FIRST);

            expect(addingBalancer.workers).toEqual([REMOTE_WORKERS.AVAILABLE_FIRST]);
        });
    });

    describe('.removeWorker(worker)', () =>
    {
        const removingBalancer = WORKER_BALANCERS.REMOVING;

        it('should remove a known worker', () =>
        {
            removingBalancer.removeWorker(REMOTE_WORKERS.AVAILABLE_FIRST);

            expect(removingBalancer.workers).toEqual([REMOTE_WORKERS.AVAILABLE_SECOND]);
        });

        it('should ignore an unknown worker', () =>
        {
            removingBalancer.removeWorker(REMOTE_WORKERS.UNAVAILABLE);

            expect(removingBalancer.workers).toEqual([REMOTE_WORKERS.AVAILABLE_SECOND]);
        });
    });

    describe('.getNextWorker()', () =>
    {
        it('should select workers round robin', () =>
        {
            const roundRobinBalancer = WORKER_BALANCERS.ROUND_ROBIN;

            const firstSelectedWorker = roundRobinBalancer.getNextWorker();
            const secondSelectedWorker = roundRobinBalancer.getNextWorker();
            const thirdSelectedWorker = roundRobinBalancer.getNextWorker();
            const fourthSelectedWorker = roundRobinBalancer.getNextWorker();

            expect(firstSelectedWorker).toBe(REMOTE_WORKERS.AVAILABLE_FIRST);
            expect(secondSelectedWorker).toBe(REMOTE_WORKERS.AVAILABLE_SECOND);
            expect(thirdSelectedWorker).toBe(REMOTE_WORKERS.AVAILABLE_FIRST);
            expect(fourthSelectedWorker).toBe(REMOTE_WORKERS.AVAILABLE_SECOND);
        });

        it('should only select available workers', () =>
        {
            const mixedBalancer = WORKER_BALANCERS.MIXED;

            const firstSelectedWorker = mixedBalancer.getNextWorker();
            const secondSelectedWorker = mixedBalancer.getNextWorker();

            expect(firstSelectedWorker).toBe(REMOTE_WORKERS.AVAILABLE_FIRST);
            expect(secondSelectedWorker).toBe(REMOTE_WORKERS.AVAILABLE_FIRST);
        });

        it('should not select a worker when none is available', () =>
        {
            const worker = WORKER_BALANCERS.UNAVAILABLE.getNextWorker();

            expect(worker).toBeUndefined();
        });

        it('should not select a worker when it has none', () =>
        {
            const worker = emptyBalancer.getNextWorker();

            expect(worker).toBeUndefined();
        });
    });

    describe('.run(request)', () =>
    {
        it('should run the request on the next worker', async () =>
        {
            const promise = WORKER_BALANCERS.RUNNING.run(REQUESTS.FIRST);

            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, VALUES.REMOTE_RESULT));
        });

        it('should throw a worker not available error when it has no available worker', async () =>
        {
            const promise = emptyBalancer.run(REQUESTS.NON_EXISTING);

            await expect(promise).rejects.toEqual(new NoWorkerAvailable('nonExisting'));
            await expect(promise).rejects.toHaveProperty('fqn', 'nonExisting');
            await expect(promise).rejects.toHaveProperty('name', 'Error');
        });
    });
});
