
import { describe, expect, it } from 'vitest';

import BuildFailed from '../src/errors/BuildFailed';
import ReadingSegmentFailed from '../src/source/segment/errors/ReadingSegmentFailed';

import { BUILD_MANAGERS } from './fixtures';

describe('BuildManager', () =>
{
    describe('.build()', () =>
    {
        // Reading and building the application is covered by the application reader and builder tests.
        // A successful build writes to the real target location, so it is not tested here.

        it('should throw a build failed error when the application cannot be read', async () =>
        {
            const promise = BUILD_MANAGERS.INVALID_SEGMENTS.build();

            await expect(promise).rejects.toThrow(new BuildFailed(undefined));
            await expect(promise).rejects.toHaveProperty('cause', expect.any(ReadingSegmentFailed));
        });
    });
});
