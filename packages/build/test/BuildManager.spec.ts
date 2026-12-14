
import { describe, expect, it } from 'vitest';

import BuildFailed from '../src/errors/BuildFailed';
import ReadingSegmentFailed from '../src/source/segment/errors/ReadingSegmentFailed';

import { BUILD_MANAGERS, CONFIGURATIONS } from './fixtures';

const buildManager = BUILD_MANAGERS.GENERAL;

describe('BuildManager', () =>
{
    describe('.build(configuration, logLevel)', () =>
    {
        // Reading and building the application is covered by the application reader and builder tests.
        // A successful build writes to the real target location, so it is not tested here.

        it('should throw a build failed error when the application cannot be read', async () =>
        {
            // Fails while reading, so it never writes to the (real) target location
            const promise = buildManager.build(CONFIGURATIONS.INVALID_SEGMENTS);

            await expect(promise).rejects.toThrow(new BuildFailed(undefined));
            await expect(promise).rejects.toHaveProperty('cause', expect.any(ReadingSegmentFailed));
        });
    });
});
