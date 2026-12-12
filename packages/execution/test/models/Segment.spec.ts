
import { describe, expect, it } from 'vitest';

import { CLASSES, CLASS_IMPLEMENTATIONS, PROCEDURES, SEGMENTS } from './fixtures';

const generalSegment = SEGMENTS.GENERAL;
const emptySegment = SEGMENTS.EMPTY;

describe('models/Segment', () =>
{
    describe('.id', () =>
    {
        it('should have an id', () =>
        {
            const id = generalSegment.id;

            expect(id).toBe('general');
        });
    });

    describe('.addClass(clazz)', () =>
    {
        // Adding classes is already done in the fixture

        it('should return itself for chaining', () =>
        {
            const result = generalSegment.addClass(CLASSES.PERSON);

            expect(result).toBe(generalSegment);
        });
    });

    describe('.hasClass(fqn)', () =>
    {
        it('should have an existing class', () =>
        {
            const hasClass = generalSegment.hasClass('Person');

            expect(hasClass).toBeTruthy();
        });

        it('should not have a non-existing class', () =>
        {
            const hasClass = generalSegment.hasClass('nonExisting');

            expect(hasClass).toBeFalsy();
        });
    });

    describe('.getClass(fqn)', () =>
    {
        it('should get an existing class', () =>
        {
            const clazz = generalSegment.getClass('Person');

            expect(clazz).toBe(CLASSES.PERSON);
        });

        it('should not get a non-existing class', () =>
        {
            const clazz = generalSegment.getClass('nonExisting');

            expect(clazz).toBeUndefined();
        });
    });

    describe('.getClassByImplementation(implementation)', () =>
    {
        it('should get a class by its implementation', () =>
        {
            const clazz = generalSegment.getClassByImplementation(CLASS_IMPLEMENTATIONS.PERSON);

            expect(clazz).toBe(CLASSES.PERSON);
        });

        it('should not get a class for an unregistered implementation', () =>
        {
            const clazz = generalSegment.getClassByImplementation(CLASS_IMPLEMENTATIONS.UNREGISTERED);

            expect(clazz).toBeUndefined();
        });
    });

    describe('.getClasses()', () =>
    {
        it('should get all classes', () =>
        {
            const classes = generalSegment.getClasses();

            expect(classes).toHaveLength(1);
            expect(classes).toContain(CLASSES.PERSON);
        });

        it('should get no classes from an empty segment', () =>
        {
            const classes = emptySegment.getClasses();

            expect(classes).toHaveLength(0);
        });
    });

    describe('.addProcedure(procedure)', () =>
    {
        // Adding procedures is already done in the fixture

        it('should return itself for chaining', () =>
        {
            const result = generalSegment.addProcedure(PROCEDURES.PUBLIC);

            expect(result).toBe(generalSegment);
        });
    });

    describe('.hasProcedure(fqn)', () =>
    {
        it('should have public, protected and private procedures', () =>
        {
            const hasPublicProcedure = generalSegment.hasProcedure('public');
            const hasProtectedProcedure = generalSegment.hasProcedure('protected');
            const hasPrivateProcedure = generalSegment.hasProcedure('private');

            expect(hasPublicProcedure).toBeTruthy();
            expect(hasProtectedProcedure).toBeTruthy();
            expect(hasPrivateProcedure).toBeTruthy();
        });

        it('should not have a non-existing procedure', () =>
        {
            const hasProcedure = generalSegment.hasProcedure('nonExisting');

            expect(hasProcedure).toBeFalsy();
        });
    });

    describe('.getProcedure(fqn)', () =>
    {
        it('should get an existing procedure', () =>
        {
            const procedure = generalSegment.getProcedure('private');

            expect(procedure).toBe(PROCEDURES.PRIVATE);
        });

        it('should not get a non-existing procedure', () =>
        {
            const procedure = generalSegment.getProcedure('nonExisting');

            expect(procedure).toBeUndefined();
        });
    });

    describe('.getExposedProcedures()', () =>
    {
        it('should return public and protected procedures only', () =>
        {
            const procedures = generalSegment.getExposedProcedures();

            expect(procedures).toHaveLength(2);
            expect(procedures).toContain(PROCEDURES.PROTECTED);
            expect(procedures).toContain(PROCEDURES.PUBLIC);
        });

        it('should return no procedures from an empty segment', () =>
        {
            const procedures = emptySegment.getExposedProcedures();

            expect(procedures).toHaveLength(0);
        });
    });
});
