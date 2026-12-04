
import { describe, expect, it } from 'vitest';

import { NotImplemented } from '@jitar/errors';
import { Request, RunModes, Version } from '@jitar/execution';

import DummyRunner from '../../src/dummy/DummyRunner';
import States from '../../src/common/definitions/States';

const runner = new DummyRunner();

describe('dummy/DummyRunner', () =>
{
    describe('.url', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => runner.url;

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.state', () =>
    {
        it('should always be available', () =>
        {
            const state = runner.state;

            expect(state).toBe(States.AVAILABLE);
        });
    });

    describe('.trustKey', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => runner.trustKey;

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.start()', () =>
    {
        it('should start without doing anything', async () =>
        {
            const promise = runner.start();

            await expect(promise).resolves.toBeUndefined();
        });
    });

    describe('.stop()', () =>
    {
        it('should stop without doing anything', async () =>
        {
            const promise = runner.stop();

            await expect(promise).resolves.toBeUndefined();
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should always be healthy', async () =>
        {
            const healthy = await runner.isHealthy();

            expect(healthy).toBeTruthy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should have no health checks', async () =>
        {
            const health = await runner.getHealth();

            expect(health).toEqual(new Map());
        });
    });

    describe('.updateState()', () =>
    {
        it('should always be available', async () =>
        {
            const state = await runner.updateState();

            expect(state).toBe(States.AVAILABLE);
        });
    });

    describe('.getProcedureNames()', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => runner.getProcedureNames();

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.hasProcedure(name)', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => runner.hasProcedure('procedure');

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.run(request)', () =>
    {
        it('should not be implemented', () =>
        {
            const request = new Request('procedure', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const run = () => runner.run(request);

            expect(run).toThrow(new NotImplemented());
        });
    });
});
