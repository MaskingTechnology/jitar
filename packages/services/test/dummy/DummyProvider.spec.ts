
import { describe, expect, it } from 'vitest';

import { NotImplemented } from '@jitar/errors';

import DummyProvider from '../../src/dummy/DummyProvider';
import States from '../../src/common/definitions/States';

const provider = new DummyProvider();

describe('dummy/DummyProvider', () =>
{
    describe('.url', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => provider.url;

            expect(run).toThrow(new NotImplemented());
        });
    });

    describe('.state', () =>
    {
        it('should always be available', () =>
        {
            const state = provider.state;

            expect(state).toBe(States.AVAILABLE);
        });
    });

    describe('.start()', () =>
    {
        it('should start without doing anything', async () =>
        {
            const promise = provider.start();

            await expect(promise).resolves.toBeUndefined();
        });
    });

    describe('.stop()', () =>
    {
        it('should stop without doing anything', async () =>
        {
            const promise = provider.stop();

            await expect(promise).resolves.toBeUndefined();
        });
    });

    describe('.isHealthy()', () =>
    {
        it('should always be healthy', async () =>
        {
            const healthy = await provider.isHealthy();

            expect(healthy).toBeTruthy();
        });
    });

    describe('.getHealth()', () =>
    {
        it('should have no health checks', async () =>
        {
            const health = await provider.getHealth();

            expect(health).toEqual(new Map());
        });
    });

    describe('.updateState()', () =>
    {
        it('should always be available', async () =>
        {
            const state = await provider.updateState();

            expect(state).toBe(States.AVAILABLE);
        });
    });

    describe('.provide(filename)', () =>
    {
        it('should not be implemented', () =>
        {
            const run = () => provider.provide('index.html');

            expect(run).toThrow(new NotImplemented());
        });
    });
});
