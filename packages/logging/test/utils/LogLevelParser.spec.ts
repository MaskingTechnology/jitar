
import { describe, expect, it } from 'vitest';

import { LogLevels } from '../../src';
import InvalidLogLevel from '../../src/errors/InvalidLogLevel';
import LogLevelParser from '../../src/utils/LogLevelParser';

const logLevelParser = new LogLevelParser();

describe('utils/LogLevelParser', () =>
{
    describe('.parse(logLevel)', () =>
    {
        it('should parse a debug log level', () =>
        {
            const logLevel = logLevelParser.parse('DEBUG');

            expect(logLevel).toBe(LogLevels.DEBUG);
        });

        it('should parse an info log level', () =>
        {
            const logLevel = logLevelParser.parse('INFO');

            expect(logLevel).toBe(LogLevels.INFO);
        });

        it('should parse a warn log level', () =>
        {
            const logLevel = logLevelParser.parse('WARN');

            expect(logLevel).toBe(LogLevels.WARN);
        });

        it('should parse an error log level', () =>
        {
            const logLevel = logLevelParser.parse('ERROR');

            expect(logLevel).toBe(LogLevels.ERROR);
        });

        it('should parse a fatal log level', () =>
        {
            const logLevel = logLevelParser.parse('FATAL');

            expect(logLevel).toBe(LogLevels.FATAL);
        });

        it('should parse log levels case insensitive', () =>
        {
            const lowerCaseLogLevel = logLevelParser.parse('fatal');
            const mixedCaseLogLevel = logLevelParser.parse('Warn');

            expect(lowerCaseLogLevel).toBe(LogLevels.FATAL);
            expect(mixedCaseLogLevel).toBe(LogLevels.WARN);
        });

        it('should throw an invalid log level error for an unknown log level', () =>
        {
            const run = () => logLevelParser.parse('all');

            expect(run).toThrow(new InvalidLogLevel('all'));
        });
    });
});
