
import { describe, expect, it } from 'vitest';

import { BadRequest, Forbidden, NotFound, NotImplemented, PaymentRequired, ServerError, ServiceUnavailable, Teapot, Unauthorized } from '@jitar/errors';
import { ImplementationNotFound, InvalidParameterValue, InvalidVersionNumber, MissingParameterValue, ProcedureNotFound, UnknownParameter } from '@jitar/execution';

import jitarSegment from '../src/jitarSegment';

describe('jitarSegment', () =>
{
    it('should have the @jitar id', () =>
    {
        const id = jitarSegment.id;

        expect(id).toBe('@jitar');
    });

    it('should contain all general error classes', () =>
    {
        const badRequest = jitarSegment.getClass('@jitar/errors/BadRequest');
        const forbidden = jitarSegment.getClass('@jitar/errors/Forbidden');
        const notFound = jitarSegment.getClass('@jitar/errors/NotFound');
        const notImplemented = jitarSegment.getClass('@jitar/errors/NotImplemented');
        const paymentRequired = jitarSegment.getClass('@jitar/errors/PaymentRequired');
        const serverError = jitarSegment.getClass('@jitar/errors/ServerError');
        const serviceUnavailable = jitarSegment.getClass('@jitar/errors/ServiceUnavailable');
        const teapot = jitarSegment.getClass('@jitar/errors/Teapot');
        const unauthorized = jitarSegment.getClass('@jitar/errors/Unauthorized');

        expect(badRequest?.implementation).toBe(BadRequest);
        expect(forbidden?.implementation).toBe(Forbidden);
        expect(notFound?.implementation).toBe(NotFound);
        expect(notImplemented?.implementation).toBe(NotImplemented);
        expect(paymentRequired?.implementation).toBe(PaymentRequired);
        expect(serverError?.implementation).toBe(ServerError);
        expect(serviceUnavailable?.implementation).toBe(ServiceUnavailable);
        expect(teapot?.implementation).toBe(Teapot);
        expect(unauthorized?.implementation).toBe(Unauthorized);
    });

    it('should contain all execution error classes', () =>
    {
        const implementationNotFound = jitarSegment.getClass('@jitar/execution/ImplementationNotFound');
        const invalidParameterValue = jitarSegment.getClass('@jitar/execution/InvalidParameterValue');
        const invalidVersionNumber = jitarSegment.getClass('@jitar/execution/InvalidVersionNumber');
        const missingParameterValue = jitarSegment.getClass('@jitar/execution/MissingParameterValue');
        const procedureNotFound = jitarSegment.getClass('@jitar/execution/ProcedureNotFound');
        const unknownParameter = jitarSegment.getClass('@jitar/execution/UnknownParameter');

        expect(implementationNotFound?.implementation).toBe(ImplementationNotFound);
        expect(invalidParameterValue?.implementation).toBe(InvalidParameterValue);
        expect(invalidVersionNumber?.implementation).toBe(InvalidVersionNumber);
        expect(missingParameterValue?.implementation).toBe(MissingParameterValue);
        expect(procedureNotFound?.implementation).toBe(ProcedureNotFound);
        expect(unknownParameter?.implementation).toBe(UnknownParameter);
    });

    it('should not contain any other classes', () =>
    {
        const classes = jitarSegment.getClasses();

        expect(classes).toHaveLength(15);
    });
});
