
import { beforeEach, describe, expect, it } from 'vitest';

import { ModuleNotLoaded } from '@jitar/sourcing';

import { RESOURCE_MANAGERS, SOURCING_MANAGERS } from './fixtures';

const resourceManager = RESOURCE_MANAGERS.GENERAL;
const emptyResourceManager = RESOURCE_MANAGERS.EMPTY;
const failingResourceManager = RESOURCE_MANAGERS.FAILING;
const sourcingManager = SOURCING_MANAGERS.MEMORY;

beforeEach(() =>
{
    sourcingManager.clear();
});

describe('server/ResourceManager', () =>
{
    describe('.start()', () =>
    {
        it('should import the set up scripts', async () =>
        {
            await resourceManager.start();

            expect(sourcingManager.imported).toEqual(['setUp.js']);
        });

        it('should not import anything without set up scripts', async () =>
        {
            await emptyResourceManager.start();

            expect(sourcingManager.imported).toHaveLength(0);
        });

        it('should throw when a set up script cannot be imported', async () =>
        {
            const promise = failingResourceManager.start();

            await expect(promise).rejects.toEqual(new ModuleNotLoaded('unknown.js', undefined));
        });
    });

    describe('.stop()', () =>
    {
        it('should import the tear down scripts', async () =>
        {
            await resourceManager.stop();

            expect(sourcingManager.imported).toEqual(['tearDown.js']);
        });

        it('should not import anything without tear down scripts', async () =>
        {
            await emptyResourceManager.stop();

            expect(sourcingManager.imported).toHaveLength(0);
        });

        it('should throw when a tear down script cannot be imported', async () =>
        {
            const promise = failingResourceManager.stop();

            await expect(promise).rejects.toEqual(new ModuleNotLoaded('unknown.js', undefined));
        });
    });
});
