
import { describe, expect, it } from 'vitest';

import { ImplementationNotFound, InvalidParameterValue, InvalidVersionNumber, MissingParameterValue, ProcedureNotFound, UnknownParameter } from '@jitar/execution';

import jitarSegment from '../src/jitarSegment';

describe('jitarSegment', () =>
{
    it('should have the @jitar id', () =>
    {
        const id = jitarSegment.id;

        expect(id).toBe('@jitar');
    });

    it('should contain all execution error classes', () =>
    {
        const implementationNotFound = jitarSegment.getClass('@jitar/execution/ImplementationNotFound');
        const invalidParameterValue = jitarSegment.getClass('@jitar/execution/InvalidParameterValue');
        const invalidVersionNumber = jitarSegment.getClass('@jitar/execution/InvalidVersionNumber');
        const missingParameterValue = jitarSegment.getClass('@jitar/execution/MissingParameterValue');
        const procedureNotFound = jitarSegment.getClass('@jitar/execution/ProcedureNotFound');
        const unknownParameter = jitarSegment.getClass('@jitar/execution/UnknownParameter');

        expect(jitarSegment.getClasses()).toHaveLength(6);
        expect(implementationNotFound?.implementation).toBe(ImplementationNotFound);
        expect(invalidParameterValue?.implementation).toBe(InvalidParameterValue);
        expect(invalidVersionNumber?.implementation).toBe(InvalidVersionNumber);
        expect(missingParameterValue?.implementation).toBe(MissingParameterValue);
        expect(procedureNotFound?.implementation).toBe(ProcedureNotFound);
        expect(unknownParameter?.implementation).toBe(UnknownParameter);
    });
});
