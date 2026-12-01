
import Application from '../../../src/models/Application';

import { SEGMENTS } from './segments.fixture';

const generalApplication = new Application();
generalApplication.addSegment(SEGMENTS.GENERAL);
generalApplication.addSegment(SEGMENTS.EMPTY);

// The first segment contains a private procedure with the same fqn as a public procedure in the second segment
const multiSegmentApplication = new Application();
multiSegmentApplication.addSegment(SEGMENTS.HIDDEN);
multiSegmentApplication.addSegment(SEGMENTS.GENERAL);

// The second segment has the same id as the first one, so it replaces it
const replacedApplication = new Application();
replacedApplication.addSegment(SEGMENTS.GENERAL);
replacedApplication.addSegment(SEGMENTS.GENERAL_REPLACEMENT);

// Gets its segments cleared by the tests
const clearableApplication = new Application();
clearableApplication.addSegment(SEGMENTS.GENERAL);

export const APPLICATIONS =
{
    GENERAL: generalApplication,
    MULTI_SEGMENT: multiSegmentApplication,
    REPLACED: replacedApplication,
    CLEARABLE: clearableApplication
};
