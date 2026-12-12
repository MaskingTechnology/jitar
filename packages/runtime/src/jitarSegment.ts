
import {
    Segment,
    Class,
    ImplementationNotFound,
    InvalidParameterValue,
    InvalidVersionNumber,
    MissingParameterValue,
    ProcedureNotFound,
    UnknownParameter
    
} from '@jitar/execution';

const jitarSegment = new Segment('@jitar');

const implementationNotFound = new Class('@jitar/execution/ImplementationNotFound', ImplementationNotFound);
const invalidParameterValue = new Class('@jitar/execution/InvalidParameterValue', InvalidParameterValue);
const invalidVersionNumber = new Class('@jitar/execution/InvalidVersionNumber', InvalidVersionNumber);
const missingParameterValue = new Class('@jitar/execution/MissingParameterValue', MissingParameterValue);
const procedureNotFound = new Class('@jitar/execution/ProcedureNotFound', ProcedureNotFound);
const unknownParameter = new Class('@jitar/execution/UnknownParameter', UnknownParameter);

jitarSegment.addClass(implementationNotFound);
jitarSegment.addClass(invalidParameterValue);
jitarSegment.addClass(invalidVersionNumber);
jitarSegment.addClass(missingParameterValue);
jitarSegment.addClass(procedureNotFound);
jitarSegment.addClass(unknownParameter);

export default jitarSegment;
