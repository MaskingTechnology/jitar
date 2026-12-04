
import { BadRequest, Forbidden, NotFound, NotImplemented, PaymentRequired, ServerError, ServiceUnavailable, Teapot, Unauthorized } from '@jitar/errors';

import ProcedureNotFound from '../../../src/errors/ProcedureNotFound';

import { VALUES } from './values.fixture';

const message = VALUES.ERROR_MESSAGE;

export const ERRORS =
{
    BAD_REQUEST: new BadRequest(message),
    FORBIDDEN: new Forbidden(message),
    NOT_FOUND: new NotFound(message),
    NOT_IMPLEMENTED: new NotImplemented(message),
    PAYMENT_REQUIRED: new PaymentRequired(message),
    SERVER_ERROR: new ServerError(message),
    SERVICE_UNAVAILABLE: new ServiceUnavailable(message),
    TEAPOT: new Teapot(message),
    UNAUTHORIZED: new Unauthorized(message),
    DERIVED: new ProcedureNotFound('fqn'), // Extends NotFound
    GENERIC: new Error(message),
    NON_ERROR: message // Thrown values are not always errors
};
