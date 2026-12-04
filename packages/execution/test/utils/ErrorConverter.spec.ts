
import { describe, expect, it } from 'vitest';

import { BadRequest, Forbidden, NotFound, NotImplemented, PaymentRequired, ServerError, ServiceUnavailable, Teapot, Unauthorized } from '@jitar/errors';

import StatusCodes from '../../src/definitions/StatusCodes';
import ErrorConverter from '../../src/utils/ErrorConverter';

import { ERRORS, VALUES } from './fixtures';

const errorConverter = new ErrorConverter();

describe('utils/ErrorConverter', () =>
{
    describe('.toStatus(error)', () =>
    {
        it('should convert known errors to their status code', () =>
        {
            const badRequestStatus = errorConverter.toStatus(ERRORS.BAD_REQUEST);
            const forbiddenStatus = errorConverter.toStatus(ERRORS.FORBIDDEN);
            const notFoundStatus = errorConverter.toStatus(ERRORS.NOT_FOUND);
            const notImplementedStatus = errorConverter.toStatus(ERRORS.NOT_IMPLEMENTED);
            const paymentRequiredStatus = errorConverter.toStatus(ERRORS.PAYMENT_REQUIRED);
            const serverErrorStatus = errorConverter.toStatus(ERRORS.SERVER_ERROR);
            const serviceUnavailableStatus = errorConverter.toStatus(ERRORS.SERVICE_UNAVAILABLE);
            const teapotStatus = errorConverter.toStatus(ERRORS.TEAPOT);
            const unauthorizedStatus = errorConverter.toStatus(ERRORS.UNAUTHORIZED);

            expect(badRequestStatus).toBe(StatusCodes.BAD_REQUEST);
            expect(forbiddenStatus).toBe(StatusCodes.FORBIDDEN);
            expect(notFoundStatus).toBe(StatusCodes.NOT_FOUND);
            expect(notImplementedStatus).toBe(StatusCodes.NOT_IMPLEMENTED);
            expect(paymentRequiredStatus).toBe(StatusCodes.PAYMENT_REQUIRED);
            expect(serverErrorStatus).toBe(StatusCodes.SERVER_ERROR);
            expect(serviceUnavailableStatus).toBe(StatusCodes.SERVICE_UNAVAILABLE);
            expect(teapotStatus).toBe(StatusCodes.TEAPOT);
            expect(unauthorizedStatus).toBe(StatusCodes.UNAUTHORIZED);
        });

        it('should convert a derived error to the status code of its base error', () =>
        {
            const status = errorConverter.toStatus(ERRORS.DERIVED);

            expect(status).toBe(StatusCodes.NOT_FOUND);
        });

        it('should convert unknown errors to a server error status code', () =>
        {
            const genericStatus = errorConverter.toStatus(ERRORS.GENERIC);
            const nonErrorStatus = errorConverter.toStatus(ERRORS.NON_ERROR);

            expect(genericStatus).toBe(StatusCodes.SERVER_ERROR);
            expect(nonErrorStatus).toBe(StatusCodes.SERVER_ERROR);
        });
    });

    describe('.fromStatus(status, message)', () =>
    {
        it('should convert known status codes to their error', () =>
        {
            const badRequest = errorConverter.fromStatus(StatusCodes.BAD_REQUEST, VALUES.ERROR_MESSAGE);
            const forbidden = errorConverter.fromStatus(StatusCodes.FORBIDDEN, VALUES.ERROR_MESSAGE);
            const notFound = errorConverter.fromStatus(StatusCodes.NOT_FOUND, VALUES.ERROR_MESSAGE);
            const notImplemented = errorConverter.fromStatus(StatusCodes.NOT_IMPLEMENTED, VALUES.ERROR_MESSAGE);
            const paymentRequired = errorConverter.fromStatus(StatusCodes.PAYMENT_REQUIRED, VALUES.ERROR_MESSAGE);
            const serverError = errorConverter.fromStatus(StatusCodes.SERVER_ERROR, VALUES.ERROR_MESSAGE);
            const serviceUnavailable = errorConverter.fromStatus(StatusCodes.SERVICE_UNAVAILABLE, VALUES.ERROR_MESSAGE);
            const teapot = errorConverter.fromStatus(StatusCodes.TEAPOT, VALUES.ERROR_MESSAGE);
            const unauthorized = errorConverter.fromStatus(StatusCodes.UNAUTHORIZED, VALUES.ERROR_MESSAGE);

            expect(badRequest).toEqual(new BadRequest(VALUES.ERROR_MESSAGE));
            expect(forbidden).toEqual(new Forbidden(VALUES.ERROR_MESSAGE));
            expect(notFound).toEqual(new NotFound(VALUES.ERROR_MESSAGE));
            expect(notImplemented).toEqual(new NotImplemented(VALUES.ERROR_MESSAGE));
            expect(paymentRequired).toEqual(new PaymentRequired(VALUES.ERROR_MESSAGE));
            expect(serverError).toEqual(new ServerError(VALUES.ERROR_MESSAGE));
            expect(serviceUnavailable).toEqual(new ServiceUnavailable(VALUES.ERROR_MESSAGE));
            expect(serviceUnavailable).toBeInstanceOf(ServiceUnavailable); // toEqual doesn't compare the error class
            expect(teapot).toEqual(new Teapot(VALUES.ERROR_MESSAGE));
            expect(unauthorized).toEqual(new Unauthorized(VALUES.ERROR_MESSAGE));
        });

        it('should convert unknown status codes to a server error', () =>
        {
            const error = errorConverter.fromStatus(StatusCodes.OK, VALUES.ERROR_MESSAGE);

            expect(error).toEqual(new ServerError(VALUES.ERROR_MESSAGE));
        });

        it('should use the default error message when no message is given', () =>
        {
            const error = errorConverter.fromStatus(StatusCodes.BAD_REQUEST);

            expect(error).toEqual(new BadRequest());
        });
    });
});
