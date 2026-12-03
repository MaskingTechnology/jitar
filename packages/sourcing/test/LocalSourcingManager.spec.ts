
import { describe, expect, it } from 'vitest';

import { InvalidLocation, LocalSourcingManager } from '../src';

import { FILENAMES, SOURCING_MANAGERS } from './fixtures';

const sourcingManager = SOURCING_MANAGERS.LOCAL;

describe('LocalSourcingManager', () =>
{
    // These tests use the real application fixture on the local file system.

    describe('.fork(location)', () =>
    {
        it('should create a sourcing manager for a sub-location', async () =>
        {
            const forkedManager = sourcingManager.fork(FILENAMES.INPUTS.NESTED_LOCATION);

            const filenames = await forkedManager.filter(FILENAMES.INPUTS.JS_PATTERN);
            expect(forkedManager).toBeInstanceOf(LocalSourcingManager);
            expect(filenames).toEqual(FILENAMES.OUTPUTS.NESTED_JS_FILES);
        });

        it('should throw an error when the location is outside the root', () =>
        {
            const run = () => sourcingManager.fork(FILENAMES.INPUTS.OUTSIDE_LOCATION);

            expect(run).toThrow(new InvalidLocation(FILENAMES.INPUTS.OUTSIDE_LOCATION));
        });
    });
});
