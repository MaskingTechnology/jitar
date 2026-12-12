
import { describe, expect, it } from 'vitest';

import { EXECUTABLES, IMPLEMENTATIONS } from './fixtures';

const privateImplementation = IMPLEMENTATIONS.PRIVATE;
const protectedImplementation = IMPLEMENTATIONS.PROTECTED;
const publicImplementation = IMPLEMENTATIONS.PUBLIC;
const parameterImplementation = IMPLEMENTATIONS.PARAMETERS;
const versionedImplementation = IMPLEMENTATIONS.V1_0_5;

describe('models/Implementation', () =>
{
    describe('.version', () =>
    {
        it('should have a default version', () =>
        {
            const version = privateImplementation.version;

            expect(version.toString()).toBe('0.0.0');
        });

        it('should have a specific version', () =>
        {
            const version = versionedImplementation.version;

            expect(version.toString()).toBe('1.0.5');
        });
    });

    describe('.public', () =>
    {
        it('should be public', () =>
        {
            const isPublic = publicImplementation.public;

            expect(isPublic).toBe(true);
        });

        it('should not be public', () =>
        {
            const isPrivatePublic = privateImplementation.public;
            const isProtectedPublic = protectedImplementation.public;

            expect(isPrivatePublic).toBe(false);
            expect(isProtectedPublic).toBe(false);
        });
    });

    describe('.protected', () =>
    {
        it('should be protected', () =>
        {
            const isProtected = protectedImplementation.protected;

            expect(isProtected).toBe(true);
        });

        it('should not be protected', () =>
        {
            const isPrivateProtected = privateImplementation.protected;
            const isPublicProtected = publicImplementation.protected;

            expect(isPrivateProtected).toBe(false);
            expect(isPublicProtected).toBe(false);
        });
    });

    describe('.private', () =>
    {
        it('should be private', () =>
        {
            const isPrivate = privateImplementation.private;

            expect(isPrivate).toBe(true);
        });

        it('should not be private', () =>
        {
            const isProtectedPrivate = protectedImplementation.private;
            const isPublicPrivate = publicImplementation.private;

            expect(isProtectedPrivate).toBe(false);
            expect(isPublicPrivate).toBe(false);
        });
    });

    describe('.parameters', () =>
    {
        it('should have no parameters', () =>
        {
            const parameters = publicImplementation.parameters;

            expect(parameters).toHaveLength(0);
        });

        it('should have parameters', () =>
        {
            const parameters = parameterImplementation.parameters;

            expect(parameters).toHaveLength(2);

            expect(parameters[0].name).toBe('mandatory');
            expect(parameters[0].isOptional).toBe(false);

            expect(parameters[1].name).toBe('optional');
            expect(parameters[1].isOptional).toBe(true);
        });
    });

    describe('.executable', () =>
    {
        it('should have an executable', () =>
        {
            const executable = publicImplementation.executable;

            expect(executable).toBe(EXECUTABLES.PUBLIC);
        });
    });
});
