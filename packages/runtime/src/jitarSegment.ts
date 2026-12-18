
import { BadRequest, Forbidden, NotFound, NotImplemented, PaymentRequired, ServerError, ServiceUnavailable, Teapot, Unauthorized } from '@jitar/errors';
import { Segment, Class, ImplementationNotFound, InvalidParameterValue, InvalidVersionNumber, MissingParameterValue, ProcedureNotFound, UnknownParameter } from '@jitar/execution';

const jitarSegment = new Segment('@jitar');

const badRequest = new Class('@jitar/errors/BadRequest', BadRequest);
const forbidden = new Class('@jitar/errors/Forbidden', Forbidden);
const notFound = new Class('@jitar/errors/NotFound', NotFound);
const notImplemented = new Class('@jitar/errors/NotImplemented', NotImplemented);
const paymentRequired = new Class('@jitar/errors/PaymentRequired', PaymentRequired);
const serverError = new Class('@jitar/errors/ServerError', ServerError);
const serviceUnavailable = new Class('@jitar/errors/ServiceUnavailable', ServiceUnavailable);
const teapot = new Class('@jitar/errors/Teapot', Teapot);
const unauthorized = new Class('@jitar/errors/Unauthorized', Unauthorized);

const implementationNotFound = new Class('@jitar/execution/ImplementationNotFound', ImplementationNotFound);
const invalidParameterValue = new Class('@jitar/execution/InvalidParameterValue', InvalidParameterValue);
const invalidVersionNumber = new Class('@jitar/execution/InvalidVersionNumber', InvalidVersionNumber);
const missingParameterValue = new Class('@jitar/execution/MissingParameterValue', MissingParameterValue);
const procedureNotFound = new Class('@jitar/execution/ProcedureNotFound', ProcedureNotFound);
const unknownParameter = new Class('@jitar/execution/UnknownParameter', UnknownParameter);

jitarSegment.addClass(badRequest);
jitarSegment.addClass(forbidden);
jitarSegment.addClass(notFound);
jitarSegment.addClass(notImplemented);
jitarSegment.addClass(paymentRequired);
jitarSegment.addClass(serverError);
jitarSegment.addClass(serviceUnavailable);
jitarSegment.addClass(teapot);
jitarSegment.addClass(unauthorized);

jitarSegment.addClass(implementationNotFound);
jitarSegment.addClass(invalidParameterValue);
jitarSegment.addClass(invalidVersionNumber);
jitarSegment.addClass(missingParameterValue);
jitarSegment.addClass(procedureNotFound);
jitarSegment.addClass(unknownParameter);

export default jitarSegment;
