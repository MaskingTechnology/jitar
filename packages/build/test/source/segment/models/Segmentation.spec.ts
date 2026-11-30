
import { describe, expect, it } from 'vitest';

import { FILENAMES, SEGMENTATIONS, SEGMENTS } from './fixtures';

describe('source/segment/models/Segmentation', () =>
{
    describe('.getImplementationSegments(moduleFilename)', () =>
    {
        it('should return no segments for an empty segmentation', () =>
        {
            const segments = SEGMENTATIONS.EMPTY.getImplementationSegments(FILENAMES.ACCOUNT);

            expect(segments).toHaveLength(0);
        });

        it('should return no segments for a module that is not part of any segment', () =>
        {
            const segments = SEGMENTATIONS.BANK.getImplementationSegments(FILENAMES.UNSEGMENTED);

            expect(segments).toHaveLength(0);
        });

        it('should return the segment that has implementations of the module', () =>
        {
            const segments = SEGMENTATIONS.BANK.getImplementationSegments(FILENAMES.ACCOUNT);

            expect(segments).toEqual([SEGMENTS.BANK]);
        });

        it('should return every segment that has implementations of the module', () =>
        {
            const segments = SEGMENTATIONS.BANK_AUDIT.getImplementationSegments(FILENAMES.ACCOUNT);

            expect(segments).toEqual([SEGMENTS.BANK, SEGMENTS.AUDIT]);
        });

        it('should not return a segment that only has classes of the module', () =>
        {
            const segments = SEGMENTATIONS.CLASS.getImplementationSegments(FILENAMES.ACCOUNT);

            expect(segments).toHaveLength(0);
        });

        it('should not return a segment that only contains the module through a re-export', () =>
        {
            const segments = SEGMENTATIONS.TRACED.getImplementationSegments(FILENAMES.REPORTING_INDEX);

            expect(segments).toHaveLength(0);
        });

        it('should only return the segments with implementations from a mixed segmentation', () =>
        {
            const segments = SEGMENTATIONS.MIXED.getImplementationSegments(FILENAMES.ACCOUNT);

            expect(segments).toEqual([SEGMENTS.BANK]);
        });
    });
});
