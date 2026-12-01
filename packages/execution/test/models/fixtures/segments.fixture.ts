
import Segment from '../../../src/models/Segment';

import { CLASSES } from './classes.fixture';
import { PROCEDURES } from './procedures.fixture';

export const SEGMENTS =
{
    GENERAL: new Segment('general')
        .addClass(CLASSES.PERSON)
        .addProcedure(PROCEDURES.PRIVATE)
        .addProcedure(PROCEDURES.PROTECTED)
        .addProcedure(PROCEDURES.PUBLIC)
        .addProcedure(PROCEDURES.PARAMETERS)
        .addProcedure(PROCEDURES.REST)
        .addProcedure(PROCEDURES.REST_ARRAY)
        .addProcedure(PROCEDURES.REST_OBJECT)
        .addProcedure(PROCEDURES.BROKEN)
        .addProcedure(PROCEDURES.CONTEXT)
        .addProcedure(PROCEDURES.VERSIONED),

    EMPTY: new Segment('empty')
};
