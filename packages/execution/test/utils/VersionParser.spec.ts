
import { describe, expect, it } from 'vitest';

import InvalidVersionNumber from '../../src/errors/InvalidVersionNumber';
import VersionParser from '../../src/utils/VersionParser';

import { VERSIONS } from './fixtures';

const versionParser = new VersionParser();

describe('utils/VersionParser', () =>
{
    describe('.parse(versionNumber)', () =>
    {
        it('should parse a default version for an empty string', () =>
        {
            const version = versionParser.parse('');

            expect(version).toEqual(VERSIONS.DEFAULT);
        });

        it('should parse a default version for a whitespace-only string', () =>
        {
            const version = versionParser.parse('  ');

            expect(version).toEqual(VERSIONS.DEFAULT);
        });

        it('should parse a major number', () =>
        {
            const version = versionParser.parse('1');

            expect(version).toEqual(VERSIONS.MAJOR);
        });

        it('should parse a major.minor number', () =>
        {
            const version = versionParser.parse('1.2');

            expect(version).toEqual(VERSIONS.MAJOR_MINOR);
        });

        it('should parse a major.minor.patch number', () =>
        {
            const version = versionParser.parse('1.2.3');

            expect(version).toEqual(VERSIONS.ACTUAL);
        });

        it('should not parse a number with too many parts', () =>
        {
            const run = () => versionParser.parse('1.2.3.4');

            expect(run).toThrow(new InvalidVersionNumber('1.2.3.4'));
        });

        it('should not parse a number with non-numeric parts', () =>
        {
            const run = () => versionParser.parse('1.2.a');

            expect(run).toThrow(new InvalidVersionNumber('1.2.a'));
        });

        it('should not parse a number with empty parts', () =>
        {
            const run = () => versionParser.parse('1..3');

            expect(run).toThrow(new InvalidVersionNumber('1..3'));
        });

        it('should parse a number with leading and trailing whitespace', () =>
        {
            const version = versionParser.parse(' 1.2.3 ');

            expect(version).toEqual(VERSIONS.ACTUAL);
        });

        it('should not parse a number with parts that are too large to be precise', () =>
        {
            const run = () => versionParser.parse('1.2.99999999999999999999');

            expect(run).toThrow(new InvalidVersionNumber('1.2.99999999999999999999'));
        });

        it('should parse a number with the largest precise part', () =>
        {
            const version = versionParser.parse(`1.2.${Number.MAX_SAFE_INTEGER}`);

            expect(version.patch).toBe(Number.MAX_SAFE_INTEGER);
        });
    });
});
