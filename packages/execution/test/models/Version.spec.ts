
import { describe, expect, it } from 'vitest';

import { VERSIONS } from './fixtures';

const actualVersion = VERSIONS.ACTUAL;

describe('models/Version', () =>
{
    describe('.DEFAULT', () =>
    {
        it('should be version 0.0.0', () =>
        {
            const version = VERSIONS.DEFAULT;

            expect(version.major).toBe(0);
            expect(version.minor).toBe(0);
            expect(version.patch).toBe(0);
        });
    });

    describe('.major / .minor / .patch', () =>
    {
        it('should have all version parts', () =>
        {
            const major = actualVersion.major;
            const minor = actualVersion.minor;
            const patch = actualVersion.patch;

            expect(major).toBe(1);
            expect(minor).toBe(2);
            expect(patch).toBe(3);
        });
    });

    describe('.equals(version)', () =>
    {
        it('should be equal', () =>
        {
            const isEqual = actualVersion.equals(VERSIONS.EQUAL);

            expect(isEqual).toBeTruthy();
        });

        it('should not be equal', () =>
        {
            const isGreaterEqual = actualVersion.equals(VERSIONS.GREATER);
            const isLesserEqual = actualVersion.equals(VERSIONS.LESSER);

            expect(isGreaterEqual).toBeFalsy();
            expect(isLesserEqual).toBeFalsy();
        });
    });

    describe('.greater(version)', () =>
    {
        it('should be greater', () =>
        {
            const isGreaterThanLesser = actualVersion.greater(VERSIONS.LESSER);
            const isGreaterThanLowerPatch = actualVersion.greater(VERSIONS.LOWER_PATCH);

            expect(isGreaterThanLesser).toBeTruthy();
            expect(isGreaterThanLowerPatch).toBeTruthy();
        });

        it('should not be greater', () =>
        {
            const isGreaterThanEqual = actualVersion.greater(VERSIONS.EQUAL);
            const isGreaterThanGreater = actualVersion.greater(VERSIONS.GREATER);

            expect(isGreaterThanEqual).toBeFalsy();
            expect(isGreaterThanGreater).toBeFalsy();
        });
    });

    describe('.less(version)', () =>
    {
        it('should be less', () =>
        {
            const isLessThanGreater = actualVersion.less(VERSIONS.GREATER);
            const isLessThanHigherPatch = actualVersion.less(VERSIONS.HIGHER_PATCH);

            expect(isLessThanGreater).toBeTruthy();
            expect(isLessThanHigherPatch).toBeTruthy();
        });

        it('should not be less', () =>
        {
            const isLessThanEqual = actualVersion.less(VERSIONS.EQUAL);
            const isLessThanLesser = actualVersion.less(VERSIONS.LESSER);

            expect(isLessThanEqual).toBeFalsy();
            expect(isLessThanLesser).toBeFalsy();
        });
    });

    describe('.toString()', () =>
    {
        it('should format the version as major.minor.patch', () =>
        {
            const versionString = actualVersion.toString();

            expect(versionString).toBe('1.2.3');
        });
    });
});
