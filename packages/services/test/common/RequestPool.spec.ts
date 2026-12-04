
import { describe, expect, it } from 'vitest';

import { Response, StatusCodes } from '@jitar/execution';

import RequestPool from '../../src/common/RequestPool';
import InvalidPoolSize from '../../src/common/errors/InvalidPoolSize';
import RequestCancelled from '../../src/common/errors/RequestCancelled';

import { ERRORS, REQUEST_POOLS, REQUESTS, RUNNERS } from './fixtures';

describe('common/RequestPool', () =>
{
    describe('constructor', () =>
    {
        it('should not accept a size below 1', () =>
        {
            const create = () => new RequestPool(RUNNERS.ECHO, 0);

            expect(create).toThrow(new InvalidPoolSize(0));
        });

        it('should not accept a size that is not a whole number', () =>
        {
            const create = () => new RequestPool(RUNNERS.ECHO, 1.5);

            expect(create).toThrow(new InvalidPoolSize(1.5));
        });
    });

    describe('.start()', () =>
    {
        it('should run the requests queued before starting', async () =>
        {
            const notStartedPool = REQUEST_POOLS.NOT_STARTED;
            const runner = RUNNERS.HOLDING_NOT_STARTED;
            const promise = notStartedPool.run(REQUESTS.FIRST);
            const queuedCount = runner.activeCount;

            notStartedPool.start();

            const activeCount = runner.activeCount;
            runner.releaseAll();
            expect(queuedCount).toBe(0);
            expect(activeCount).toBe(1);
            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, 'first'));
        });

        it('should run requests again after a stop', async () =>
        {
            const promise = REQUEST_POOLS.RESTARTED.run(REQUESTS.FIRST);

            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, 'first'));
        });
    });

    describe('.stop()', () =>
    {
        it('should cancel the queued requests', async () =>
        {
            const stoppingPool = REQUEST_POOLS.STOPPING;
            const promise = stoppingPool.run(REQUESTS.FIRST);

            stoppingPool.stop();

            await expect(promise).rejects.toEqual(new RequestCancelled());
            expect(RUNNERS.HOLDING_STOPPING.activeCount).toBe(0);
        });
    });

    describe('.run(request)', () =>
    {
        it('should run a request with the runner', async () =>
        {
            const promise = REQUEST_POOLS.GENERAL.run(REQUESTS.FIRST);

            await expect(promise).resolves.toEqual(new Response(StatusCodes.OK, 'first'));
        });

        it('should not run more requests at the same time than the pool size', async () =>
        {
            const runner = RUNNERS.HOLDING_LIMITED;
            const firstPromise = REQUEST_POOLS.LIMITED.run(REQUESTS.FIRST);
            const secondPromise = REQUEST_POOLS.LIMITED.run(REQUESTS.SECOND);

            const firstActiveCount = runner.activeCount;
            runner.releaseAll();
            await firstPromise;
            const secondActiveCount = runner.activeCount;
            runner.releaseAll();

            expect(firstActiveCount).toBe(1);
            expect(secondActiveCount).toBe(1);
            await expect(firstPromise).resolves.toEqual(new Response(StatusCodes.OK, 'first'));
            await expect(secondPromise).resolves.toEqual(new Response(StatusCodes.OK, 'second'));
        });

        it('should cancel a request when stopped', async () =>
        {
            const promise = REQUEST_POOLS.STOPPED.run(REQUESTS.FIRST);

            await expect(promise).rejects.toEqual(new RequestCancelled());
            expect(RUNNERS.HOLDING_STOPPED.activeCount).toBe(0);
        });

        it('should reject the request when the runner fails', async () =>
        {
            const promise = REQUEST_POOLS.FAILING.run(REQUESTS.FIRST);

            await expect(promise).rejects.toBe(ERRORS.RUNNER);
        });
    });
});
