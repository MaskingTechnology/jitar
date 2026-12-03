
import { describe, expect, it } from 'vitest';

import { InvalidPath, LocalSourcingManager } from '../src';

import { FILENAMES, SOURCING_MANAGERS } from './fixtures';

const sourcingManager = SOURCING_MANAGERS.LOCAL;

describe('LocalSourcingManager', () =>
{
    // These tests use the real application fixture on the local file system.

    describe('.fork(path)', () =>
    {
        it('should create a sourcing manager for a sub-path', async () =>
        {
            const forkedManager = sourcingManager.fork(FILENAMES.INPUTS.NESTED_PATH);

            const paths = await forkedManager.glob(FILENAMES.INPUTS.JS_PATTERN);
            expect(forkedManager).toBeInstanceOf(LocalSourcingManager);
            expect(paths).toEqual(FILENAMES.OUTPUTS.NESTED_JS_FILES);
        });

        it('should throw an error when the path is outside the root', () =>
        {
            const run = () => sourcingManager.fork(FILENAMES.INPUTS.OUTSIDE_PATH);

            expect(run).toThrow(new InvalidPath(FILENAMES.INPUTS.OUTSIDE_PATH));
        });
    });
});
