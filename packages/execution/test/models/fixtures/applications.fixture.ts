
import Application from '../../../src/models/Application';

import { SEGMENTS } from './segments.fixture';

const generalApplication = new Application();
generalApplication.addSegment(SEGMENTS.GENERAL);
generalApplication.addSegment(SEGMENTS.EMPTY);

// Gets its segments cleared by the tests
const clearableApplication = new Application();
clearableApplication.addSegment(SEGMENTS.GENERAL);

export const APPLICATIONS =
{
    GENERAL: generalApplication,
    CLEARABLE: clearableApplication
};
