
import { describe, expect, it } from 'vitest';

import { APPLICATIONS, CLASSES, CLASS_IMPLEMENTATIONS, PROCEDURES } from './fixtures';

const application = APPLICATIONS.GENERAL;

describe('models/Application', () =>
{
    describe('.addSegment(segment)', () =>
    {
        // Adding segments is already done in the fixture

        it('should replace a segment with the same id', () =>
        {
            const replacedApplication = APPLICATIONS.REPLACED;

            const hasClass = replacedApplication.hasClass('Person');

            expect(hasClass).toBeFalsy();
        });
    });

    describe('.clearSegments()', () =>
    {
        const clearableApplication = APPLICATIONS.CLEARABLE;

        it('should remove all segments', () =>
        {
            clearableApplication.clearSegments();

            expect(clearableApplication.getClassNames()).toHaveLength(0);
            expect(clearableApplication.getExposedProcedureNames()).toHaveLength(0);
        });
    });

    describe('.getClassNames()', () =>
    {
        it('should contain all class names', () =>
        {
            const classNames = application.getClassNames();

            expect(classNames).toHaveLength(1);
            expect(classNames).toContain('Person');
        });
    });

    describe('.hasClass(fqn)', () =>
    {
        it('should have an existing class', () =>
        {
            const hasClass = application.hasClass('Person');

            expect(hasClass).toBeTruthy();
        });

        it('should not have a non-existing class', () =>
        {
            const hasClass = application.hasClass('nonExisting');

            expect(hasClass).toBeFalsy();
        });
    });

    describe('.getClass(fqn)', () =>
    {
        it('should get an existing class', () =>
        {
            const clazz = application.getClass('Person');

            expect(clazz).toBe(CLASSES.PERSON);
        });

        it('should not get a non-existing class', () =>
        {
            const clazz = application.getClass('nonExisting');

            expect(clazz).toBeUndefined();
        });
    });

    describe('.getClassByImplementation(implementation)', () =>
    {
        it('should get a class by its implementation', () =>
        {
            const clazz = application.getClassByImplementation(CLASS_IMPLEMENTATIONS.PERSON);

            expect(clazz).toBe(CLASSES.PERSON);
        });

        it('should not get a class for an unregistered implementation', () =>
        {
            const clazz = application.getClassByImplementation(CLASS_IMPLEMENTATIONS.UNREGISTERED);

            expect(clazz).toBeUndefined();
        });
    });

    describe('.getExposedProcedureNames()', () =>
    {
        it('should contain all public and protected procedure names', () =>
        {
            const procedureNames = application.getExposedProcedureNames();

            expect(procedureNames).toHaveLength(2);
            expect(procedureNames).toContain('protected');
            expect(procedureNames).toContain('public');
        });
    });

    describe('.hasExposedProcedure(fqn)', () =>
    {
        it('should have public and protected procedures', () =>
        {
            const hasProtectedProcedure = application.hasExposedProcedure('protected');
            const hasPublicProcedure = application.hasExposedProcedure('public');

            expect(hasProtectedProcedure).toBeTruthy();
            expect(hasPublicProcedure).toBeTruthy();
        });

        it('should not have private procedures', () =>
        {
            const hasPrivateProcedure = application.hasExposedProcedure('private');

            expect(hasPrivateProcedure).toBeFalsy();
        });

        it('should have a procedure that is exposed in another segment than the first one containing it', () =>
        {
            const hasProcedure = APPLICATIONS.MULTI_SEGMENT.hasExposedProcedure('public');

            expect(hasProcedure).toBeTruthy();
        });

        it('should not have a non-existing procedure', () =>
        {
            const hasProcedure = application.hasExposedProcedure('nonExisting');

            expect(hasProcedure).toBeFalsy();
        });
    });

    describe('.getProcedure(fqn)', () =>
    {
        it('should get an existing procedure', () =>
        {
            const procedure = application.getProcedure('public');

            expect(procedure).toBe(PROCEDURES.PUBLIC);
        });

        it('should get a private procedure', () =>
        {
            const procedure = application.getProcedure('private');

            expect(procedure).toBe(PROCEDURES.PRIVATE);
        });

        it('should not get a non-existing procedure', () =>
        {
            const procedure = application.getProcedure('nonExisting');

            expect(procedure).toBeUndefined();
        });
    });
});
