
import { Segment, SegmentModule, SegmentProcedure, Segmentation, type SegmentImplementation } from '../../../../src/source/segment';

import { FILENAMES as MODEL_FILENAMES, IMPLEMENTATIONS } from '../models/fixtures';

function createSegment(name: string, implementation: SegmentImplementation): Segment
{
    const segment = new Segment(name);
    const module = new SegmentModule(MODEL_FILENAMES.ACCOUNT, 'domain', { [implementation.importKey]: {} }, true);

    module.addMember(implementation);
    segment.setModule(module);
    segment.setProcedure(new SegmentProcedure(implementation.fqn, [implementation]));

    return segment;
}

export const SEGMENTATIONS =
{
    // The same implementation in two segments
    VALID: new Segmentation([createSegment('first', IMPLEMENTATIONS.BALANCE), createSegment('second', IMPLEMENTATIONS.BALANCE_COPY)]),

    // The same export with a different access in the second segment
    CONFLICTING_IMPLEMENTATION: new Segmentation([createSegment('first', IMPLEMENTATIONS.BALANCE), createSegment('second', IMPLEMENTATIONS.BALANCE_OTHER_ACCESS)]),

    // Another export under the same fqn in the second segment
    CONFLICTING_PROCEDURE: new Segmentation([createSegment('first', IMPLEMENTATIONS.BALANCE), createSegment('second', IMPLEMENTATIONS.BALANCE_OTHER_MODEL)])
};
