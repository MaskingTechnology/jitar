
import { Segment } from '@jitar/execution';

import { PROCEDURES } from './procedures.fixture';

const firstSegment = new Segment('first');
firstSegment.addProcedure(PROCEDURES.PUBLIC);
firstSegment.addProcedure(PROCEDURES.ECHO_DATE);
firstSegment.addProcedure(PROCEDURES.READ_ENCODING);

const secondSegment = new Segment('second');
secondSegment.addProcedure(PROCEDURES.PROTECTED);
secondSegment.addProcedure(PROCEDURES.PRIVATE);

export const SEGMENTS =
{
    FIRST: firstSegment,
    SECOND: secondSegment
};
