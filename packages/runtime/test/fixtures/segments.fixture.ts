
import { Segment } from '@jitar/execution';

import { CLASSES } from './classes.fixture';
import { PROCEDURES } from './procedures.fixture';

const generalSegment = new Segment('general');

generalSegment.addClass(CLASSES.PERSON);

Object.values(PROCEDURES).forEach(procedure => generalSegment.addProcedure(procedure));

export const SEGMENTS =
{
    GENERAL: generalSegment
};
