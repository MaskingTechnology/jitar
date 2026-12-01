
import { describe, expect, it } from 'vitest';

import Version from '../../src/models/Version';

import { IMPLEMENTATIONS, PROCEDURES } from './fixtures';

const privateProcedure = PROCEDURES.PRIVATE;
const protectedProcedure = PROCEDURES.PROTECTED;
const publicProcedure = PROCEDURES.PUBLIC;
const versionedProcedure = PROCEDURES.VERSIONED;
const defaultVersionedProcedure = PROCEDURES.DEFAULT_VERSIONED;
const replacedProcedure = PROCEDURES.REPLACED;

describe('models/Procedure', () =>
{
    describe('.fqn', () =>
    {
        it('should have a fqn', () =>
        {
            const fqn = privateProcedure.fqn;

            expect(fqn).toBe('private');
        });
    });

    describe('.public', () =>
    {
        it('should have public implementations', () =>
        {
            const isPublic = publicProcedure.public;

            expect(isPublic).toBeTruthy();
        });

        it('should not have public implementations', () =>
        {
            const isPrivatePublic = privateProcedure.public;
            const isProtectedPublic = protectedProcedure.public;

            expect(isPrivatePublic).toBeFalsy();
            expect(isProtectedPublic).toBeFalsy();
        });
    });

    describe('.protected', () =>
    {
        it('should have protected implementations', () =>
        {
            const isProtected = protectedProcedure.protected;

            expect(isProtected).toBeTruthy();
        });

        it('should not have protected implementations', () =>
        {
            const isPrivateProtected = privateProcedure.protected;
            const isPublicProtected = publicProcedure.protected;

            expect(isPrivateProtected).toBeFalsy();
            expect(isPublicProtected).toBeFalsy();
        });
    });

    describe('.addImplementation(implementation)', () =>
    {
        // Adding implementations is already done in the fixture

        it('should return itself for chaining', () =>
        {
            const result = publicProcedure.addImplementation(IMPLEMENTATIONS.PUBLIC);

            expect(result).toBe(publicProcedure);
        });

        it('should replace the implementation of an existing version', () =>
        {
            const implementation = replacedProcedure.getImplementation(new Version(1, 0, 0));

            expect(implementation).toBe(IMPLEMENTATIONS.REPLACEMENT);
        });

        it('should only consider the replacing implementation for access', () =>
        {
            const isPublic = replacedProcedure.public;

            expect(isPublic).toBeFalsy();
        });
    });

    describe('.getImplementation(version)', () =>
    {
        it('should get an exact version of an implementation', () =>
        {
            const implementation = versionedProcedure.getImplementation(new Version(1, 0, 5));

            expect(implementation?.version.toString()).toBe('1.0.5');
        });

        it('should get the closest lower version of an implementation if no exact version is found', () =>
        {
            const patchImplementation = versionedProcedure.getImplementation(new Version(1, 0, 3));
            const minorImplementation = versionedProcedure.getImplementation(new Version(1, 0, 9));
            const majorImplementation = versionedProcedure.getImplementation(new Version(2, 0, 0));

            expect(patchImplementation?.version.toString()).toBe('1.0.0');
            expect(minorImplementation?.version.toString()).toBe('1.0.5');
            expect(majorImplementation?.version.toString()).toBe('1.1.0');
        });

        it('should get the default version of an implementation', () =>
        {
            const implementation = publicProcedure.getImplementation(Version.DEFAULT);

            expect(implementation?.version.toString()).toBe('0.0.0');
        });

        it('should not get an implementation for a version lower than the lowest registered version', () =>
        {
            const implementation = versionedProcedure.getImplementation(new Version(0, 0, 1));

            expect(implementation).toBeUndefined();
        });

        it('should fall back to the default version of an implementation if it is the closest lower version', () =>
        {
            const implementation = defaultVersionedProcedure.getImplementation(new Version(1, 0, 0));

            expect(implementation).toBe(IMPLEMENTATIONS.V0_0_0);
        });

        it('should prefer an exact version over the default version of an implementation', () =>
        {
            const implementation = defaultVersionedProcedure.getImplementation(new Version(2, 0, 0));

            expect(implementation).toBe(IMPLEMENTATIONS.V2_0_0);
        });
    });
});
